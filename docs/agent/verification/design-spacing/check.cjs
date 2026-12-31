// 웹 서버를 NEXT_PUBLIC_WS_URL=ws://127.0.0.1:<포트>/ws 로 띄운 뒤 playwright-core가 있는 환경에서
// PORT=<포트> BROWSER=chromium|webkit WIDTH=375|320 OUT=캡처폴더 [ONLY=이름,이름] node check.cjs
// 시안 치수(812 화면, 상태바 44, 홈 막대 34)와 비교한다. API와 소켓은 모두 모의 응답이라 실제 서버에 요청하지 않는다.
const { chromium, webkit } = require("playwright-core");

const engine = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const width = Number(process.env.WIDTH ?? 375);
const base = `http://localhost:${process.env.PORT ?? 3000}`;
const only = process.env.ONLY?.split(",");
const wide = width === 375;
const today = "2026-12-31";
const now = `${today}T10:00:00+09:00`;
const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">${body}</svg>`;
const photo = svg(
  '<rect width="800" height="600" fill="#c96"/><circle cx="400" cy="300" r="250" fill="#369"/>',
);

const me = { userId: 1, nickname: "나", profileImageUrl: null, role: "MEMBER" };
const friend = { userId: 2, nickname: "모락친구", profileImageUrl: null, role: "HOST" };
const chat = (id, over) => ({
  id,
  type: "USER",
  clientMessageId: null,
  sender: friend,
  content: "오늘도 열시미 했습니다!",
  reply: null,
  createdAt: `${today}T00:12:0${id}Z`,
  ...over,
});
const reply = { certificationId: 11, authorNickname: "모락친구", certDate: today };
const thanks = "함께해주셔서 감사해요!";
const messages = [
  chat(2),
  chat(3, { sender: me, content: thanks }),
  chat(4, { sender: me, content: "오늘도 꾸준히 하셨네요!!!!", reply }),
];
const warning = chat(1, {
  type: "SYSTEM",
  sender: null,
  content: "모락친구(방장)님의 업무 경고가 2회 누적되었어요.",
});
const challenge = {
  id: 424,
  title: "매일 아침 6시 기상 인증인증인증",
  description: "",
  commonMission: "일어나서 바로 찍은 사진 1장",
  visibility: "PRIVATE",
  status: "IN_PROGRESS",
  myParticipationStatus: "ACTIVE",
  startDate: "2026-12-20",
  endDate: "2027-01-02",
  currentCount: 8,
  capacity: 8,
  pointAmount: 0,
};
const judgment = (id, nickname, certDate, due) => ({
  certificationId: id,
  userId: id,
  nickname,
  profileImageUrl: null,
  role: "MEMBER",
  certDate,
  submittedAt: `${certDate}T20:10:00+09:00`,
  judgeDueAt: `${due}T12:00:00+09:00`,
  imageUrl: "/mock-photo",
});
const dueToday = [
  judgment(5, "찬규", "2026-12-30", today),
  judgment(6, "모락이", "2026-12-30", today),
];
const dueTomorrow = judgment(7, "산책대장", today, "2027-01-01");
const applicant = (id, nickname, appliedAt, status = "PENDING") => ({
  participationId: id,
  status,
  message: "꾸준한 아침 루틴을 만들고 싶어요!",
  appliedAt,
  applicant: { userId: id, nickname, profileImageUrl: null, medals: [] },
});
const participation = (id, title, over) => ({
  participationId: id,
  challengeId: id,
  title,
  category: "LIFESTYLE",
  visibility: "PRIVATE",
  startDate: "2026-12-15",
  endDate: "2026-12-28",
  pointAmount: 0,
  myRole: "HOST",
  myStatus: "ACTIVE",
  challengeStatus: "IN_PROGRESS",
  currentCount: 3,
  capacity: 5,
  pendingJudgeCount: 2,
  ...over,
});
const room = (id, title, memberCount, durationDays, unreadCount, status = "ONGOING") => ({
  challengeId: id,
  title,
  memberCount,
  durationDays,
  unreadCount,
  status,
  coverImageUrl: null,
  visibility: "PRIVATE",
  startDate: "2026-12-15",
  endDate: "2026-12-28",
  writable: true,
  lastMessage: { id, type: "USER", content: "이미지를 첨부하였습니다.", createdAt: now },
});
const days = ["PENDING", "APPROVED", "REJECTED", "NOT_SUBMITTED", "APPROVED"].map((status, i) => ({
  certDate: `2026-12-${30 - i}`,
  status,
  certificationId: status === "NOT_SUBMITTED" ? null : i + 1,
  imageUrl: null,
  submittedAt: null,
}));

async function open(browser, scenario) {
  const context = await browser.newContext({
    viewport: { width, height: 812 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
    serviceWorkers: "block",
  });
  context.setDefaultTimeout(10000);
  await context.addCookies([{ name: "access_token", value: "mock", url: base }]);
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(scenario.now ?? now));
  await page.routeWebSocket(/\/ws$/, (ws) =>
    ws.onMessage((raw) => {
      if (raw.toString().startsWith("CONNECT"))
        ws.send("CONNECTED\nversion:1.2\nheart-beat:0,0\n\n\0");
    }),
  );
  await page.route("**/*", (route) => {
    const request = route.request();
    const { origin, pathname, searchParams, protocol } = new URL(request.url());
    if (protocol === "blob:" || protocol === "data:") return route.continue();
    if (origin !== base) return route.abort();
    if (pathname.startsWith("/mock-photo"))
      return scenario.photoFails
        ? route.fulfill({ status: 500 })
        : route.fulfill({ contentType: "image/svg+xml", body: photo });
    if (!pathname.startsWith("/api/")) return route.continue();
    const ok = (data) => route.fulfill({ json: { success: true, data, error: null } });
    const rest = pathname.replace(/^\/api\/challenges\/424\/?/, "");
    if (pathname === "/api/users/me") return ok({ ...me, onboarded: true, termsAgreed: true });
    if (pathname === "/api/users/2")
      return ok({
        userId: 2,
        nickname: "고구마깡",
        profileImageUrl: null,
        bio: "꾸준히 해 볼게요",
        profileLinkUrl: "https://link.link/momomo",
        interests: ["STUDY"],
      });
    if (pathname === "/api/users/2/medals") return ok({ medals: [] });
    if (pathname === "/api/medals")
      return ok({
        categories: [1, 2, 3].map((category) => ({
          category: String(category),
          name: "메달",
          medals: [1, 2, 3].map((level) => ({
            code: `${category}-${level}`,
            level,
            iconUrl: null,
          })),
        })),
      });
    if (pathname === "/api/users/me/participations")
      return ok({
        items: [
          participation(424, challenge.title),
          participation(2, "운동"),
          participation(3, "매일 아침 6시 기상인증", { pendingJudgeCount: 0 }),
          participation(424, challenge.title, { challengeStatus: "RECRUITING" }),
          participation(4, "독서", { challengeStatus: "RECRUITING", pendingJudgeCount: null }),
        ].filter((item) => (item.challengeStatus === "RECRUITING") === !!scenario.recruiting),
        nextCursor: null,
        hasNext: false,
      });
    if (pathname === "/api/chat/ws-ticket") return ok({ ticket: "mock", expiresIn: 30 });
    if (pathname === "/api/chat/rooms") {
      const ended = searchParams.get("status") === "ENDED";
      return ok({
        ongoingCount: 3,
        endedCount: 2,
        rooms: ended
          ? [room(4, "자소서 준비", 30, 14, 0, "ENDED"), room(5, "10분 운동하기", 4, 7, 0, "ENDED")]
          : [
              room(1, "매일 아침 6시 기상 인증인증인증인증", 8, 14, 1),
              room(2, "영어 면접준비", 30, 14, 1000),
              room(3, "운동하기", 4, 7, 1),
            ],
      });
    }
    if (rest === "chat/messages") return ok(scenario.messages ?? messages);
    if (rest === "members/2/record")
      return ok({
        ...friend,
        certificationRate: 92,
        approvedCount: 8,
        totalCount: 9,
        currentStreak: 3,
        weeklyCount: 1,
        recent: [],
      });
    if (rest === "certifications/me")
      return ok({
        startDate: "2026-12-23",
        endDate: "2027-01-05",
        certificationRate: 88,
        failCount: 1,
        expelThreshold: 3,
        days: [{ ...days[3], certDate: today }, ...days],
      });
    if (rest === "certifications/pending-judgments") return ok(scenario.judgments ?? dueToday);
    if (/^certifications\/\d+\/(approve|reject)$/.test(rest) || request.method() === "POST")
      return ok({ certificationId: 5, status: "APPROVED" });
    if (rest === "certifications")
      return ok({
        certDate: today,
        items: scenario.path.endsWith("/new")
          ? []
          : ["모락모락", "모락친구", "고구마깡"].map((nickname, i) => ({
              certificationId: 10 + i,
              userId: 1 + i,
              role: "MEMBER",
              status: "APPROVED",
              nickname,
              profileImageUrl: null,
              imageUrl: "/mock-photo",
              submittedAt: `${today}T06:0${i + 1}:00+09:00`,
              mine: i === 0,
              liked: false,
              likeCount: 0,
            })),
      });
    if (rest === "participation-requests") {
      const status = searchParams.get("status");
      return ok({
        items: scenario.noRequests
          ? []
          : status === "PENDING"
            ? [
                applicant(1, "찬규", `${today}T09:57:00+09:00`),
                applicant(2, "모락친구", "2026-12-30T15:30:00+09:00"),
              ]
            : status === "ACTIVE"
              ? [applicant(3, "양파깡", "2026-12-30T12:00:00+09:00", "ACTIVE")]
              : [],
      });
    }
    if (rest === "" || rest === "account")
      return ok({ ...challenge, status: scenario.recruiting ? "RECRUITING" : "IN_PROGRESS" });
    return ok(null);
  });
  await page.goto(base + scenario.path);
  await page.addStyleTag({
    content:
      ":root{--safe-area-top:44px!important;--safe-area-bottom:34px!important} nextjs-portal,.tsqd-parent-container{display:none!important}",
  });
  return { page, context };
}

const box = async (locator) => {
  await locator.first().waitFor();
  return locator.first().boundingBox();
};
const css = (locator, name) =>
  locator.first().evaluate((el, key) => getComputedStyle(el)[key], name);
const text = (page, value, exact = true) => page.getByText(value, { exact });
const openProfile = (page) =>
  page.getByRole("button", { name: "모락친구 님의 프로필 보기" }).click();
const grey = "rgb(87, 89, 95)";
const chatPath = "/challenges/424/chat";
const judge = "/challenges/424/manage/certifications";
const requests = "/challenges/424/manage/requests";

/** 확인 항목: [이름, 실제 값, 시안 값, 375px에서만 보는지] */
const scenarios = [
  {
    name: "list",
    path: "/chats",
    check: async (page) => {
      const notice = await box(text(page, "채팅방 챌린지 관련사항").locator("../.."));
      const row = await box(page.getByRole("link", { name: /기상 인증인증/ }));
      return [
        ["안내 상자 y", notice.y, 158],
        ["안내 상자와 첫 줄 간격", row.y - notice.y - notice.height, 12],
        [
          "고르지 않은 탭 글자색",
          await css(page.getByRole("tab", { name: "종료 2" }), "color"),
          grey,
        ],
        [
          "고른 탭 글자색",
          await css(page.getByRole("tab", { name: "진행중 3" }), "color"),
          "rgb(255, 255, 255)",
        ],
      ];
    },
  },
  {
    name: "ended",
    path: "/chats",
    act: (page) => page.getByRole("tab", { name: "종료 2" }).click(),
    check: async (page) => [
      ["첫 줄 y", (await box(page.getByRole("link", { name: /자소서/ }))).y, 158],
    ],
  },
  {
    name: "chat-warning",
    path: chatPath,
    messages: [warning, ...messages.slice(0, 2)],
    check: async (page) => {
      const card = await box(page.getByRole("listitem").filter({ hasText: "판정 업무 경고 안내" }));
      const title = page.locator("h1 > span");
      return [
        ["날짜 글자 y", (await box(page.locator("li > time"))).y, 133],
        ["경고 카드 y", card.y, 169],
        ["경고 카드와 이름 간격", (await box(text(page, "모락친구"))).y - card.y - card.height, 24],
        ["제목 폭", (await box(title.nth(0))).width, 197],
        [
          "제목과 인원 간격",
          (await box(title.nth(1))).x -
            (await box(title.nth(0))).x -
            (await box(title.nth(0))).width,
          4,
        ],
      ];
    },
  },
  {
    name: "chat-reply",
    path: chatPath,
    check: async (page) => {
      const sent = await box(text(page, thanks, false));
      const incoming = await box(text(page, "오늘도 열시미 했습니다!"));
      const answered = await box(page.getByRole("button", { name: /원본 열기/ }).locator(".."));
      return [
        ["받은 메시지 이름 y", (await box(text(page, "모락친구"))).y, 187],
        ["받은 말풍선과 보낸 말풍선 간격", sent.y - incoming.y - incoming.height, 24],
        ["이어 보낸 말풍선 간격", answered.y - sent.y - sent.height, 8],
      ];
    },
  },
  {
    name: "story-empty",
    path: chatPath,
    photoFails: true,
    act: (page) => page.getByRole("button", { name: /원본 열기/ }).click(),
    check: async (page) => {
      const slot = text(page, "사진을 불러오지 못했어요.").locator("../..");
      return [["사진 실패 칸 색", await css(slot, "backgroundColor"), "rgb(236, 236, 236)"]];
    },
  },
  {
    name: "judgment",
    path: judge,
    check: async (page) => {
      const card = await box(text(page, "판정마감").locator("../.."));
      return [
        ["제목", (await page.locator("h1").innerText()).trim(), "인증관리"],
        [
          "챌린지 카드 y",
          (await box(page.getByRole("button", { name: /다른 챌린지 선택/ }))).y,
          112,
        ],
        // 처리완료 탭(48)이 없어 시안보다 48 위다.
        ["마감 카드 y", card.y, 286 - 48],
        ["마감 카드 높이", card.height, 64, true],
        ["첫 인증 카드 y", (await box(page.locator("article"))).y, 362 - 48],
        ["일차 배지 굵기", await css(text(page, "11일차 인증"), "fontWeight"), "700"],
        ["마감 문구", await text(page, "오늘 낮 12시까지 판정해 주세요").count(), 1],
      ];
    },
  },
  {
    name: "judgment-mixed",
    path: judge,
    judgments: [...dueToday, dueTomorrow],
    check: async (page) => [
      ["마감 문구", await text(page, "오늘 낮 12시까지 2건을 판정해 주세요").count(), 1],
    ],
  },
  {
    name: "judgment-tomorrow",
    path: judge,
    judgments: [dueTomorrow],
    check: async (page) => [
      ["마감 문구", await text(page, "내일 낮 12시까지 판정해 주세요").count(), 1],
    ],
  },
  {
    name: "toast",
    path: judge,
    act: async (page) => {
      await page.getByRole("button", { name: "승인하기" }).first().click();
      await text(page, "찬규님의 인증이 승인 됐습니다.").waitFor();
    },
    check: async (page) => {
      const toast = await box(text(page, "찬규님의 인증이 승인 됐습니다."));
      return [
        ["토스트 y", toast.y, 718],
        ["토스트 높이", toast.height, 44],
      ];
    },
  },
  {
    name: "photo",
    path: judge,
    act: (page) => page.getByRole("button", { name: "찬규의 인증 사진 크게 보기" }).click(),
    check: async (page) => {
      const icon = await box(page.getByRole("button", { name: "닫기" }).locator("svg"));
      return [
        ["닫기 x", icon.x, 16],
        ["닫기 y", icon.y, 74],
        ["닫기 크기", icon.width, 24],
      ];
    },
  },
  {
    name: "picker",
    path: judge,
    act: async (page) => {
      await page.getByRole("button", { name: /다른 챌린지 선택/ }).click();
      await page.waitForTimeout(700);
    },
    check: async (page) => {
      const radio = page.getByRole("radio");
      const mark = (n) => radio.nth(n).locator("> span").last();
      return [
        ["고른 동그라미 바탕", await css(mark(0), "backgroundColor"), "rgb(255, 99, 58)"],
        ["안 고른 동그라미 선", await css(mark(1), "borderTopColor"), "rgb(224, 224, 224)"],
        ["안 고른 동그라미 선 두께", await css(mark(1), "borderTopWidth"), "1px"],
        ["동그라미 크기", (await box(mark(0))).width, 20],
        ["지금 챌린지 대기 수", await radio.nth(0).getByText("진행 중 · 승인 대기 2건").count(), 1],
        ["다른 챌린지 대기 수", await radio.nth(1).getByText("진행 중 · 승인 대기 2건").count(), 1],
      ];
    },
  },
  {
    name: "requests",
    path: requests,
    recruiting: true,
    check: async (page) => [
      ["챌린지 카드 y", (await box(page.getByRole("button", { name: /다른 챌린지 선택/ }))).y, 112],
      ["첫 신청 y", (await box(page.getByRole("tabpanel").getByRole("listitem"))).y, 298],
      ["고른 탭 굵기", await css(page.getByRole("tab", { name: "대기중 2" }), "fontWeight"), "700"],
      [
        "고르지 않은 탭 굵기",
        await css(page.getByRole("tab", { name: "처리 완료 1" }), "fontWeight"),
        "700",
      ],
    ],
  },
  {
    name: "requests-empty",
    path: requests,
    recruiting: true,
    noRequests: true,
    check: async (page) => {
      const title = text(page, "신청한 팀원이 없어요!");
      const description = text(page, /새로운 참여자가/);
      return [
        ["제목 y", (await box(title)).y, 410],
        ["제목 크기", await css(title, "fontSize"), "18px"],
        ["설명 y", (await box(description)).y, 442],
        ["설명 크기", await css(description, "fontSize"), "16px"],
        ["설명 색", await css(description, "color"), grey],
        ["탭 이름", await page.getByRole("tab").first().innerText(), "대기중"],
      ];
    },
  },
  {
    name: "record-rate",
    path: "/challenges/424/records",
    act: (page) => page.getByRole("button", { name: "내 인증률 설명" }).click(),
    check: async (page) => {
      const card = await box(page.getByRole("region", { name: "챌린지 인증 현황" }));
      const row = (n) =>
        page.getByRole("region", { name: "지난 인증" }).getByRole("listitem").nth(n);
      const tip = await box(page.getByRole("dialog", { name: "내 인증률이란?" }));
      return [
        ["요약 카드 y", card.y, 101],
        ["요약 카드 높이", card.height, 158, true],
        ["오늘 카드 y", (await box(page.getByRole("region", { name: "오늘 인증" }))).y, 286, true],
        ["첫 줄 y", (await box(row(0))).y, 427, true],
        ["줄 간격", (await box(row(2))).y - (await box(row(1))).y, 44],
        ["줄 선 색", await css(row(0), "borderBottomColor"), "rgb(236, 236, 236)"],
        ["머리 아래 선", await css(page.locator("header"), "borderBottomWidth"), "0px"],
        ["말풍선 x", tip.x, 90, true],
        ["말풍선 y", tip.y, 221, true],
      ];
    },
  },
  {
    name: "record-fail",
    path: "/challenges/424/records",
    act: (page) => page.getByRole("button", { name: "누적 실패 설명" }).click(),
    check: async (page) => {
      const tip = await box(page.getByRole("dialog", { name: "퇴장 기준이란?" }));
      return [
        ["말풍선 x", tip.x, 27, true],
        ["말풍선 y", tip.y, 224, true],
      ];
    },
  },
  {
    name: "record-status",
    path: "/challenges/424/records",
    act: (page) => page.getByRole("button", { name: "상태 설명" }).click(),
    check: async (page) => {
      const tip = await box(page.getByRole("dialog", { name: "상태 설명" }));
      return [
        ["말풍선 x", tip.x, 99, true],
        ["말풍선 y", tip.y, 426, true],
      ];
    },
  },
  ...[false, true].map((picked) => ({
    name: picked ? "submit-photo" : "submit",
    path: "/challenges/424/certifications/new",
    act: async (page) => {
      await page.getByRole("button", { name: "앨범" }).waitFor();
      if (!picked) return;
      await page
        .locator('input[type="file"]')
        .first()
        .setInputFiles({ name: "p.svg", mimeType: "image/svg+xml", buffer: Buffer.from(photo) });
      await page.getByRole("button", { name: "제출하기" }).waitFor();
    },
    check: async (page) => {
      const card = await box(page.locator("main header"));
      const note = text(page, /하루 1번 제출/);
      const slot = await box(note.locator("xpath=preceding-sibling::div[1]"));
      const button = await box(page.getByRole("button", { name: picked ? "제출하기" : "촬영" }));
      return [
        ["요약 카드 y", card.y, 108],
        ["요약 카드 높이", card.height, 82, true],
        ["사진 칸 y", slot.y, 206, true],
        ["안내 글 y", (await box(note)).y, 670, true],
        ["안내 글 크기", await css(note, "fontSize"), "12px"],
        ["버튼 y", button.y, 710],
        ["머리 아래 선", await css(page.locator("header").first(), "borderBottomWidth"), "0px"],
      ];
    },
  })),
  {
    name: "profile-record",
    path: chatPath,
    act: openProfile,
    check: async (page) => {
      const tabs = await box(page.getByRole("tablist"));
      const title = await box(text(page, "개인 인증 현황"));
      const summary = await box(text(page, "인증 완료").locator("../.."));
      return [
        ["탭 y", tabs.y, 292],
        ["제목 y", title.y, 364],
        ["수치 카드 y", summary.y, 617],
      ];
    },
  },
  {
    name: "profile-medal",
    path: chatPath,
    act: async (page) => {
      await openProfile(page);
      await page.getByRole("tab", { name: "메달" }).click();
    },
    check: async (page) => {
      const item = page.getByRole("tabpanel").getByRole("listitem");
      return [
        ["제목 y", (await box(page.getByRole("heading", { name: /메달 획득/ }))).y, 364],
        ["첫 메달 y", (await box(item)).y, 407],
        ["메달 줄 간격", (await box(item.nth(3))).y - (await box(item)).y, 144],
      ];
    },
  },
];

async function run(browser, scenario) {
  const { page, context } = await open(browser, scenario);
  let failed = 0;
  try {
    await scenario.act?.(page);
    const results = await scenario.check(page);
    results.push([
      "가로 넘침",
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    ]);
    for (const [label, actual, expected, wideOnly] of results) {
      if (wideOnly && !wide) continue;
      const pass =
        typeof expected === "number"
          ? Math.abs(actual - expected) <= (engine === "webkit" ? 2 : 1)
          : actual === expected;
      if (pass) continue;
      failed += 1;
      console.log(`✗ ${scenario.name} · ${label}: ${actual} (시안 ${expected})`);
    }
  } catch (error) {
    failed += 1;
    console.log(`✗ ${scenario.name} · ${error.message.split("\n").slice(0, 3).join(" ")}`);
  }
  if (process.env.OUT) {
    await page.waitForTimeout(300);
    await page.screenshot({
      path: `${process.env.OUT}/${scenario.name}-${engine}-${width}.png`,
      animations: "disabled",
    });
  }
  await context.close();
  return failed;
}

(async () => {
  const browser = await (engine === "webkit" ? webkit : chromium).launch();
  const queue = scenarios.filter(({ name }) => !only || only.includes(name));
  const total = queue.length;
  let failed = 0;
  // 개발 서버와 PC에 무리가 가지 않게 화면 세 개씩만 함께 연다.
  await Promise.all(
    [0, 1, 2].map(async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const count = await run(browser, next);
        failed += count;
      }
    }),
  );
  await browser.close();
  console.log(`${engine} ${width}px: 화면 ${total}개, 어긋난 항목 ${failed}개`);
  process.exitCode = failed ? 1 : 0;
})();
