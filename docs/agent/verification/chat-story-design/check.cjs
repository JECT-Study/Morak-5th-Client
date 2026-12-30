// 웹 서버를 NEXT_PUBLIC_WS_URL=ws://127.0.0.1:<포트>/ws 로 띄운 뒤 playwright-core가 있는 환경에서
// PORT=<포트> node --test check.cjs
// BROWSER=webkit이면 WebKit, WIDTH=320이면 폭 320으로 확인한다. OUT에 폴더를 주면 캡처를 남긴다.
// API와 소켓은 모두 모의 응답이라 실제 서버에 요청하지 않는다.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { test } = require("node:test");
const { chromium, webkit } = require("playwright-core");

const engine = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const width = Number(process.env.WIDTH ?? 375);
const url = `http://localhost:${process.env.PORT ?? 3000}`;
const photo = process.env.PHOTO
  ? { contentType: "image/png", body: fs.readFileSync(process.env.PHOTO) }
  : {
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#c96"/><circle cx="400" cy="300" r="250" fill="#369"/></svg>',
    };

const me = { userId: 1, nickname: "나", profileImageUrl: null, role: "MEMBER" };
const host = { userId: 2, nickname: "모락친구", profileImageUrl: null, role: "HOST" };
const today = "2026-12-31";
const chat = (id, over) => ({
  id,
  type: "USER",
  clientMessageId: null,
  sender: host,
  content: "오늘도 열시미 했습니다!",
  reply: null,
  createdAt: `${today}T00:12:0${id}Z`,
  ...over,
});
const reply = { certificationId: 11, authorNickname: "모락친구", certDate: today };
const base = [
  chat(2),
  chat(3, { sender: me, content: "함께해주셔서 감사해요!" }),
  chat(4, { sender: me, content: "오늘도 꾸준히 하셨네요!!!", reply }),
];
const warning = chat(1, {
  type: "SYSTEM",
  sender: null,
  content: "모락친구(방장)님의 업무 경고가 2회 누적되었어요.",
});

let browser;
test.before(async () => {
  browser = await (engine === "webkit" ? webkit : chromium).launch();
});
test.after(() => browser.close());

async function openRoom(
  t,
  { messages = base, status = "ACTIVE", photoFails = false, answer = true } = {},
) {
  const context = await browser.newContext({
    viewport: { width, height: 812 },
    isMobile: true,
    hasTouch: true,
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
    serviceWorkers: "block",
  });
  t.after(() => context.close());
  context.setDefaultTimeout(8000);
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(`${today}T10:00:00+09:00`));
  const sent = [];
  let subscription;
  await page.routeWebSocket(/\/ws$/, (ws) => {
    ws.onMessage((raw) => {
      const frame = raw.toString();
      if (frame.startsWith("CONNECT"))
        return ws.send("CONNECTED\nversion:1.2\nheart-beat:0,0\n\n\0");
      if (frame.startsWith("SUBSCRIBE") && /destination:\/topic/.test(frame))
        subscription = /\nid:(.+)/.exec(frame)[1];
      if (!frame.startsWith("SEND")) return;
      const body = JSON.parse(frame.slice(frame.indexOf("\n\n") + 2).replace(/\0$/, ""));
      sent.push(body);
      if (!answer) return;
      const saved = chat(9, {
        sender: me,
        content: body.content,
        clientMessageId: body.clientMessageId,
      });
      ws.send(
        `MESSAGE\nsubscription:${subscription}\nmessage-id:9\ndestination:/topic/challenges/424/chat\n\n${JSON.stringify(saved)}\0`,
      );
    });
  });
  const state = { photoFails, photoRequests: 0 };
  await page.route("**/*", (route) => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== url) return route.abort();
    const ok = (data) => route.fulfill({ json: { success: true, data, error: null } });
    if (pathname.startsWith("/mock-photo")) {
      state.photoRequests += 1;
      return state.photoFails ? route.fulfill({ status: 500 }) : route.fulfill(photo);
    }
    if (!pathname.startsWith("/api/")) return route.continue();
    if (pathname === "/api/users/me") return ok({ ...me, onboarded: true });
    if (pathname === "/api/chat/ws-ticket") return ok({ ticket: "mock", expiresIn: 30 });
    if (pathname === "/api/chat/rooms") return ok({ rooms: [] });
    if (pathname === "/api/challenges/424/chat/messages") return ok(messages);
    if (pathname === "/api/challenges/424/certifications")
      return ok({
        certDate: today,
        items: ["모락모락", "모락친구", "고구마깡"].map((nickname, index) => ({
          certificationId: 10 + index,
          userId: 1 + index,
          role: "MEMBER",
          status: "APPROVED",
          nickname,
          profileImageUrl: null,
          imageUrl: `/mock-photo-${index}`,
          submittedAt: `${today}T06:0${index + 1}:00+09:00`,
          mine: index === 0,
          liked: false,
          likeCount: 0,
        })),
      });
    if (pathname === "/api/challenges/424")
      return ok({
        id: 424,
        title: "매일 아침 6시 기상 인증인증인증",
        visibility: "PRIVATE",
        status: status === "COMPLETED" ? "ENDED" : "IN_PROGRESS",
        myParticipationStatus: status,
        startDate: "2026-12-20",
        endDate: "2027-01-10",
        currentCount: 8,
        capacity: 8,
        pointAmount: 0,
      });
    return ok(null);
  });
  await page.goto(`${url}/challenges/424/chat`);
  // 시안의 상태바 44, 아래 안전 영역 34를 흉내 낸다.
  await page.addStyleTag({
    content:
      ":root{--safe-area-top:44px!important;--safe-area-bottom:34px!important} nextjs-portal,.tsqd-parent-container{display:none!important}",
  });
  if (messages.length > 0) await page.getByRole("log").waitFor();
  await page.evaluate(() => document.fonts.ready);
  return { page, sent, state };
}

const capture = async (page, name) => {
  if (!process.env.OUT) return;
  await page.waitForTimeout(300);
  await page.screenshot({
    path: `${process.env.OUT}/${name}-${engine}-${width}.png`,
    animations: "disabled",
  });
};
const box = (locator) => locator.boundingBox();
const css = (locator, ...names) =>
  locator.evaluate((el, keys) => keys.map((key) => getComputedStyle(el)[key]), names);
const near = (actual, expected, label, tolerance = 1) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} (기대 ${expected})`);
const noOverflow = async (page) =>
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);

async function openStory(t, options) {
  const room = await openRoom(t, options);
  await room.page.getByRole("button", { name: /원본 열기/ }).tap();
  const story = room.page.getByRole("dialog", { name: "인증 스토리" });
  await story.getByRole("status").filter({ hasText: "3개 중 2번째" }).waitFor();
  return {
    ...room,
    story,
    prev: story.getByRole("button", { name: "이전 인증" }),
    next: story.getByRole("button", { name: "다음 인증" }),
    field: story.getByLabel("인증 스토리 답글"),
    at: (n) =>
      story
        .getByRole("status")
        .filter({ hasText: `3개 중 ${n}번째` })
        .waitFor({ timeout: 3000 }),
  };
}

test("말풍선·이름·경고 카드가 시안 치수와 같다", async (t) => {
  const { page } = await openRoom(t, { messages: [warning, ...base] });
  const card = page.getByRole("listitem").filter({ hasText: "판정 업무 경고 안내" });
  if (width === 375) near((await box(card)).height, 74, "경고 카드 높이");
  const cardBox = await box(card);
  const icon = await box(card.locator("svg"));
  near(icon.y + icon.height / 2, cardBox.y + cardBox.height / 2, "경고 아이콘 세로 가운데");
  const incoming = page.getByText("오늘도 열시미 했습니다!", { exact: true });
  const outgoing = page.getByText("함께해주셔서 감사해요!");
  near((await box(incoming)).height, 48, "받은 말풍선 높이");
  near((await box(outgoing)).height, 48, "보낸 말풍선 높이");
  const corners = ["borderTopLeftRadius", "borderTopRightRadius", "borderBottomLeftRadius"];
  assert.deepEqual(await css(incoming, ...corners), ["0px", "12px", "12px"]);
  assert.deepEqual(await css(outgoing, ...corners), ["12px", "0px", "12px"]);
  assert.deepEqual(
    await css(page.getByText("모락친구", { exact: true }), "fontSize", "fontWeight"),
    ["14px", "700"],
  );
  assert.deepEqual(await css(page.getByText("방장", { exact: true }), "backgroundColor"), [
    "rgb(245, 245, 245)",
  ]);
  assert.deepEqual(await css(page.locator("li > time").first(), "fontSize"), ["14px"]);
  await noOverflow(page);
  await capture(page, "chat-warning");
});

test("답장 말풍선과 입력창", async (t) => {
  const { page, sent } = await openRoom(t);
  const quote = page.getByRole("button", { name: /원본 열기/ });
  assert.deepEqual(await css(quote, "textAlign"), ["left"]);
  await capture(page, "chat-reply");
  const field = page.getByLabel("메시지 입력");
  await field.tap();
  assert.deepEqual(await css(field, "caretColor", "outlineStyle"), ["rgb(255, 99, 58)", "none"]);
  assert.deepEqual(await css(field.locator(".."), "boxShadow"), ["none"]);
  await field.fill("안녕하세요");
  await capture(page, "chat-typing");
  await page.getByRole("button", { name: "보내기", exact: true }).tap();
  await page.getByText("안녕하세요").waitFor();
  assert.equal(sent.length, 1);
  assert.ok(await field.evaluate((el) => el === document.activeElement), "전송 뒤 키보드 유지");
  await noOverflow(page);
});

test("빈 방과 읽기 전용 안내", async (t) => {
  const empty = await openRoom(t, { messages: [] });
  const greeting = empty.page.getByText("첫 인사를 나누고,");
  await greeting.waitFor();
  assert.deepEqual(await css(greeting, "fontSize", "fontWeight", "color"), [
    "16px",
    "500",
    "rgb(87, 89, 95)",
  ]);
  await capture(empty.page, "chat-empty");
  for (const [status, text] of [
    ["EXPELLED", "퇴장 전 까지의 기록만 확인 할 수 있어요."],
    ["COMPLETED", "종료된 챌린지의 채팅기록입니다."],
    ["EXPEL_NOTICED", "퇴장 예정인 챌린지에서는 메시지를 보낼 수 없어요."],
  ]) {
    const { page } = await openRoom(t, { status });
    const notice = page.getByText(text);
    assert.deepEqual(await css(notice, "color"), ["rgb(163, 163, 165)"]);
    near((await box(notice.locator("../.."))).height, 108, `${status} 안내 높이`);
    await noOverflow(page);
    await capture(page, `chat-${status.toLowerCase()}`);
  }
});

test("스토리 모양이 시안 치수와 같다", async (t) => {
  const { page, story } = await openStory(t);
  const image = story.getByRole("img", { name: "모락친구의 인증 사진" });
  await image.waitFor();
  const frame = await box(image.locator(".."));
  assert.deepEqual([frame.x, frame.width, Math.round(frame.height)], [16, width - 32, 460]);
  near(frame.y, 205, "사진 위치", 2);
  assert.deepEqual(await css(image, "objectFit"), ["cover"]);
  const name = story.getByText("모락친구", { exact: true });
  assert.deepEqual(await css(name, "fontSize", "fontWeight"), ["18px", "700"]);
  await story.getByText("오늘 06:02").waitFor();
  assert.deepEqual(await css(story.locator("header"), "borderBottomWidth"), ["0px"]);
  const field = await box(story.getByLabel("인증 스토리 답글").locator(".."));
  assert.deepEqual([field.x, field.y, field.width, field.height], [16, 720, width - 32, 48]);
  const notice = await box(story.getByText("답글은 팀 전체 채팅방에 공개됩니다."));
  assert.ok(notice.y > frame.y + frame.height && notice.y + notice.height < field.y);
  await capture(page, "story");
});

test("사진 좌우를 눌러 넘기고 끝에서는 멈춘다", async (t) => {
  const { prev, next, at } = await openStory(t);
  await next.tap();
  await at(3);
  assert.ok(await next.isDisabled());
  await prev.tap();
  await at(2);
  await prev.tap();
  await at(1);
  assert.ok(await prev.isDisabled());
});

test("키보드로 넘기고 끝에 닿아도 이어서 돌아올 수 있다", async (t) => {
  const { page, next, at, story } = await openStory(t);
  await next.focus();
  await page.keyboard.press("Enter");
  await at(3);
  // 끝에 닿아도 포커스는 누르던 버튼에 남고, 더 눌러도 넘어가지 않는다.
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
  assert.equal(await focused(), "다음 인증");
  await page.keyboard.press("Enter");
  await at(3);
  // WebKit은 macOS 설정에 따라 Tab으로 버튼을 건너뛰어 Alt를 함께 누른다.
  await page.keyboard.press(engine === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab");
  assert.equal(await focused(), "이전 인증");
  await capture(page, "story-focus");
  await page.keyboard.press("Enter");
  await at(2);
  await page.keyboard.press("Escape");
  await story.waitFor({ state: "detached" });
});

test("답장을 입력하던 중에 사진을 누르면 키보드만 내린다", async (t) => {
  const { page, prev, next, at, field } = await openStory(t);
  const typing = () => field.evaluate((el) => el === document.activeElement);
  for (const side of [next, prev]) {
    await field.tap();
    await field.fill("멋져요");
    await side.tap();
    await page.waitForTimeout(150);
    await at(2);
    assert.equal(await typing(), false);
    assert.equal(await field.inputValue(), "멋져요");
  }
  await capture(page, "story-typed");
  await next.tap();
  await at(3);
  // 마지막 사진의 오른쪽(비활성)을 눌러도 키보드는 내려간다.
  await field.tap();
  const spot = await box(next);
  await page.touchscreen.tap(spot.x + spot.width / 2, spot.y + spot.height / 2);
  await page.waitForTimeout(150);
  assert.equal(await typing(), false);
  await at(3);
});

test("쓰던 답글은 쓴 사진에만 남고 다른 사진으로 보내지지 않는다", async (t) => {
  const { story, sent, field, prev, next, at } = await openStory(t);
  const send = story.getByRole("button", { name: "보내기" });
  await field.fill("모락친구에게");
  await field.blur();
  await next.tap();
  await at(3);
  assert.equal(await field.inputValue(), "");
  assert.ok(await send.isDisabled());
  await field.fill("고구마깡에게");
  await field.blur();
  await prev.tap();
  await at(2);
  assert.equal(await field.inputValue(), "모락친구에게");
  await next.tap();
  await at(3);
  assert.equal(await field.inputValue(), "고구마깡에게");
  await send.tap();
  await story.waitFor({ state: "detached" });
  assert.deepEqual(
    sent.map((body) => [body.content, body.replyCertificationId]),
    [["고구마깡에게", 12]],
  );
});

test("전송 결과를 기다리는 동안에는 사진을 넘길 수 없다", async (t) => {
  const { story, sent, field, prev, next, at } = await openStory(t, { answer: false });
  await field.fill("응원해요");
  await story.getByRole("button", { name: "보내기" }).tap();
  await story.getByText("답글을 전송하는 중이에요.").waitFor();
  assert.ok((await prev.isDisabled()) && (await next.isDisabled()));
  await at(2);
  assert.equal(await field.inputValue(), "응원해요");
  assert.equal(sent.length, 1);
});

test("답글을 보내면 보고 있던 인증에 연결된다", async (t) => {
  const { story, sent, field, next, at } = await openStory(t);
  await next.tap();
  await at(3);
  const send = story.getByRole("button", { name: "보내기" });
  assert.ok(await send.isDisabled());
  await field.fill("응원해요");
  await send.tap();
  await story.waitFor({ state: "detached" });
  assert.equal(sent[0].content, "응원해요");
  assert.equal(sent[0].replyCertificationId, 12);
});

test("사진을 못 불러오면 안내와 다시 시도가 보이고 눌러진다", async (t) => {
  const { page, story, state, at } = await openStory(t, { photoFails: true });
  await story.getByText("사진을 불러오지 못했어요.").waitFor();
  await capture(page, "story-failed");
  state.photoFails = false;
  await story.getByRole("button", { name: "다시 시도" }).tap();
  await story.getByRole("img", { name: "모락친구의 인증 사진" }).waitFor();
  await at(2);
});

test("낮은 화면에서는 사진만 줄고 입력창이 보인다", async (t) => {
  const { page, story, field } = await openStory(t);
  await page.setViewportSize({ width, height: 568 });
  const image = await box(story.getByRole("img", { name: "모락친구의 인증 사진" }).locator(".."));
  const input = await box(field.locator(".."));
  assert.ok(image.height > 150 && image.y + image.height < input.y);
  assert.ok(input.y + input.height <= 568 - 34);
  await capture(page, "story-short");
});
