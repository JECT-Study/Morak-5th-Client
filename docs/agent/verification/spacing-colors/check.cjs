// 웹 서버를 띄운 뒤 playwright-core와 브라우저가 설치된 환경에서 실행한다. API는 모두 모의 응답이다.
// PORT=3291 BROWSER=chromium|webkit WIDTH=375|320 OUT=캡처폴더 [ONLY=이름,이름] node check.cjs
// 상태바 44·홈 막대 34를 넣어 시안(375×812)과 같은 y좌표로 재고, 375px에서 시안 값(want)과 비교한다.
const { mkdirSync } = require("node:fs");
const { chromium, webkit } = require("playwright-core");

const base = `http://localhost:${process.env.PORT ?? 3000}`;
const browserName = process.env.BROWSER ?? "chromium";
const width = Number(process.env.WIDTH ?? 375);
const out = process.env.OUT;
const only = process.env.ONLY?.split(",");
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const plus = (days) => new Date(Date.parse(today) + days * 864e5).toISOString().slice(0, 10);

const participation = (id, over = {}) => ({
  participationId: id * 10,
  challengeId: id,
  title: "매일 아침 6시 기상 인증하기",
  description: "규칙적인 아침 루틴으로 건강한 하루 시작",
  visibility: "PRIVATE",
  category: id === 1 ? "LIFESTYLE" : "STUDY",
  startDate: plus(-4),
  endDate: plus(9),
  capacity: 8,
  currentCount: 3,
  pointAmount: 0,
  myRole: "HOST",
  myStatus: "ACTIVE",
  challengeStatus: "IN_PROGRESS",
  progressDay: 5,
  startHeld: null,
  teamAchievementRate: null,
  todayTeamCertifications: { certifiedCount: 0, targetCount: 8, photos: [] },
  myTodayStatus: null,
  pendingJudgeCount: 0,
  replyDeadline: null,
  ...over,
});
const HELD = {
  challengeStatus: "START_HELD",
  startHeld: { currentCount: 1, minCount: 3, recruitDeadline: `${plus(1)}T12:00:00+09:00` },
};
const challenge = (id) => ({
  id,
  title: "아침 7시 기상",
  description: "아침을 함께 열어요",
  visibility: "PUBLIC",
  category: "LIFESTYLE",
  purpose: null,
  commonMission: "일어나서 시계 사진 찍기",
  verificationRules: "시계가 보이게 찍어요",
  expectations: null,
  status: id === 8 ? "RECRUITING" : id === 6 ? "START_HELD" : "IN_PROGRESS",
  startDate: id === 8 ? plus(5) : plus(-4),
  endDate: plus(20),
  capacity: 5,
  currentCount: 3,
  pointAmount: 0,
  myParticipationStatus: "ACTIVE",
  canApply: false,
  coverImageUrl: null,
  participants: [],
});

async function open(browser, s) {
  const context = await browser.newContext({
    viewport: { width, height: s.height ?? 812 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  await context.addCookies([{ name: "access_token", value: "mock", url: base }]);
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  await page.addInitScript((permission) => {
    if (!permission) return;
    const reply = (message) =>
      setTimeout(() => window.__onAppMessage?.(JSON.stringify(message)), 30);
    window.ReactNativeWebView = {
      postMessage(raw) {
        const { type } = JSON.parse(raw);
        if (type === "READY")
          reply({
            type: "APP_INFO",
            bridgeVersion: 3,
            appVersion: "1.0.0",
            features: ["push", "pushPermission"],
          });
        if (type === "GET_PUSH_PERMISSION") reply({ type: "PUSH_PERMISSION", status: permission });
      },
    };
  }, s.permission);
  await page.route("**/*", async (route) => {
    const request = route.request();
    const { origin, pathname, searchParams, protocol } = new URL(request.url());
    if (protocol === "blob:" || protocol === "data:") return route.continue();
    if (origin !== base) return route.abort();
    if (request.resourceType() === "document") {
      // 운영 빌드의 upgrade-insecure-requests는 WebKit에서 http://localhost 스크립트까지 https로 바꿔 막는다.
      const response = await route.fetch();
      const headers = response.headers();
      delete headers["content-security-policy"];
      return route.fulfill({ response, headers });
    }
    if (!pathname.startsWith("/api/")) return route.continue();
    const post = request.method() !== "GET";
    const ok = (data) => route.fulfill({ json: { success: true, data, error: null } });
    const fail = (status, code, message) =>
      route.fulfill({ status, json: { success: false, data: null, error: { code, message } } });
    if (pathname === "/api/users/me")
      return ok({
        userId: 1,
        email: null,
        nickname: s.newUser ? "" : "모락이",
        profileImageUrl: null,
        termsAgreed: s.path !== "/login?step=terms",
        marketingAgreed: false,
        onboarded: !s.newUser,
      });
    if (pathname === "/api/users/1")
      return ok({
        userId: 1,
        nickname: "모락이",
        profileImageUrl: null,
        bio: "꾸준히 해요",
        profileLinkUrl: null,
        interests: ["STUDY"],
        certificationRate: null,
        morakiStage: null,
        hasCertificationRecord: false,
        completedCount: 0,
        midwayFailCount: 0,
        medals: [],
      });
    if (/nickname/.test(pathname)) return ok({ available: true });
    if (/onboarding/.test(pathname)) return ok({ userId: 1 });
    if (pathname === "/api/users/me/home-banner") return ok({ type: "BROWSE", deadline: null });
    if (pathname === "/api/users/me/participations")
      return ok({
        items: searchParams.get("status")
          ? []
          : s.cards
            ? [participation(1), participation(2)]
            : s.held
              ? [participation(6, HELD)]
              : [],
        nextCursor: null,
        hasNext: false,
      });
    if (pathname === "/api/notifications/unread-count") return ok({ unreadCount: 2 });
    if (pathname === "/api/notifications")
      return ok({
        notifications: (s.notifications ? [1, 2, 3] : []).map((id) => ({
          id,
          type: "PARTICIPATION_APPROVED",
          title: "참여 승인",
          body: "챌린지 참여가 승인됐어요.",
          targetType: "CHALLENGE",
          targetId: 1,
          read: id > 2,
          createdAt: new Date().toISOString(),
        })),
        nextCursor: null,
      });
    if (pathname === "/api/challenges" && post) return ok({ challengeId: 8, inviteCode: "A1B2C3" });
    if (/by-code/.test(pathname)) return; // 확인 중 상태를 붙잡아 둔다
    const [, id, rest] = pathname.match(/^\/api\/challenges\/(\d+)\/?(.*)$/) ?? [];
    if (id && !rest) return ok(challenge(Number(id)));
    if (rest === "certifications") return ok({ certDate: today, items: [] });
    if (rest === "participation-requests") return ok({ items: [] });
    if (rest === "certifications/pending-judgments") return ok([]);
    return fail(403, "FORBIDDEN", "모의 응답이 없는 요청");
  });
  await page.goto(base + s.path, { waitUntil: "load" });
  await page.waitForTimeout(1800);
  await page.addStyleTag({
    content:
      "nextjs-portal,.tsqd-parent-container{display:none!important}:root{--safe-area-top:44px!important;--safe-area-bottom:34px!important}",
  });
  return { page, context };
}

const tap = (page, name, exact = true) =>
  page.getByRole("button", { name, exact }).filter({ visible: true }).first().click();
const toProfile = (page) => tap(page, "다음");
const toGuide = async (page) => {
  await toProfile(page);
  await page.getByPlaceholder("닉네임을 입력해 주세요").fill("고구마깡");
  await tap(page, "공부");
  await tap(page, "다음");
  await page.getByText("이용방법을").waitFor();
};
const step2 = async (page) => {
  await tap(page, /카테고리/, false);
  await page.getByRole("dialog").getByText("운동", { exact: true }).click();
  await tap(page, "선택완료");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await page.getByPlaceholder("챌린지 제목을 입력해주세요").fill("아침 7시 기상");
  await page.getByPlaceholder("챌린지를 한 줄로 소개해 주세요").fill("아침을 함께 열어요");
  await tap(page, "다음");
};
const step3 = async (page) => {
  await step2(page);
  await page.getByPlaceholder("매일 수행할 미션을 입력해 주세요").fill("시계 사진");
  await page.getByPlaceholder("예) 매일 아침 7시에 시계 사진 찍기").fill("시계가 보이게");
  await tap(page, "다음");
  await page.waitForTimeout(400);
};
const sheet = async (page) => {
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(700);
};
// 이 이름들은 재는 대상: 글자(정확히 일치) 또는 css= 선택자. 값은 [속성, 시안 값].
const button = (name) => `role=button[name="${name}"]`;
const scenarios = [
  {
    name: "login-terms",
    path: "/login?step=terms",
    act: sheet,
    want: {
      "[필수] 이용약관": { color: "rgb(0, 0, 0)" },
      [button("선택완료")]: { y: 724 },
    },
  },
  {
    name: "onboarding-start",
    path: "/onboarding",
    newUser: true,
    want: {
      "모락에 오신 것을 환영해요!": { y: 266 },
      "함께 도전할 준비를 해볼까요?": { y: 306, fontSize: "16px" },
      [button("다음")]: { y: 710 },
    },
  },
  {
    name: "onboarding-profile",
    path: "/onboarding",
    newUser: true,
    act: async (page) => {
      await toProfile(page);
      await tap(page, "공부");
      await page.waitForTimeout(300);
    },
    want: {
      "css=main label >> nth=0": { y: 126 },
      "css=main label >> nth=1": { y: 230 },
      "css=main label >> nth=2": { y: 362 },
      "관심 있는 도전 주제를 골라 주세요": { y: 492, fontSize: "16px" },
      [button("공부")]: { y: 524, height: 34, backgroundColor: "rgb(255, 99, 58)" },
      [button("운동")]: { fontWeight: "700" },
      [button("다음")]: { y: 710 },
    },
  },
  {
    name: "onboarding-guide",
    path: "/onboarding",
    newUser: true,
    act: toGuide,
    want: {
      "css=main h2": { y: 126 },
      "css=[data-slot=accordion-item]": { y: 244, height: 59, borderRadius: "16px" },
      "css=[data-slot=checkbox]": { y: 263.5, backgroundColor: "rgb(245, 245, 245)" },
    },
  },
  {
    name: "onboarding-guide-open",
    path: "/onboarding",
    newUser: true,
    act: async (page) => {
      await toGuide(page);
      await tap(page, "챌린지 개설 및 참여 방법 안내");
      await page.getByRole("checkbox").first().click();
    },
    want: {
      "css=[data-slot=checkbox]": { y: 268 },
      "css=[data-slot=accordion-content]": { y: 311 },
    },
  },
  {
    name: "onboarding-done",
    path: "/onboarding",
    newUser: true,
    act: async (page) => {
      await toGuide(page);
      for (const box of await page.getByRole("checkbox").all()) await box.click();
      await tap(page, "확인했어요");
      await page.getByText("이제 함께 도전할").waitFor();
      await page.waitForTimeout(500);
    },
    want: {
      "모락을 시작할 준비가 되었어요!": { y: 476, color: "rgb(47, 48, 54)" },
      "이제 함께 도전할 챌린지를 찾아보세요.": { y: 516, fontSize: "16px" },
    },
  },
  {
    name: "notification-empty",
    path: "/notifications",
    want: {
      "새로운 소식이 없습니다!": { y: 430 },
      "css=[role=tab][aria-selected=true]": {
        y: 92,
        fontWeight: "700",
        // Chromium 모바일 흉내는 선을 정수 px로 내려 2px로 잰다.
        ...(browserName === "webkit" && { borderBottomWidth: "2.5px" }),
      },
      "css=[role=tab][aria-selected=false]": { fontWeight: "700" },
      "css=[role=tablist]": { height: 48, borderBottomColor: "rgb(224, 224, 224)" },
    },
  },
  {
    name: "notification-off",
    path: "/notifications",
    permission: "denied",
    want: { "알림이 꺼져있어요": { y: 402 }, [button("알림켜기")]: { y: 474 } },
  },
  {
    name: "notification-list",
    path: "/notifications",
    notifications: true,
    want: { 오늘: { y: 164 } },
  },
  {
    name: "home-empty",
    path: "/",
    want: {
      "아직 참여중인 챌린지가 없어요!": { y: 306 },
      'role=link[name="챌린지 검색하기"]': { y: 402 },
    },
  },
  {
    name: "home-cards",
    path: "/",
    cards: true,
    want: { 생활습관: { width: 53, height: 24 }, 비공개: { width: 53 } },
  },
  {
    name: "invite",
    path: "/",
    act: async (page) => {
      await tap(page, /초대 ?코드/, false);
      await sheet(page);
    },
    want: {
      "css=[role=dialog]": { y: 235, height: 342 },
      "초대 코드 입력": { y: 321 },
      [button("코드로 참여하기")]: { y: 493 },
    },
  },
  {
    name: "invite-checking",
    path: "/",
    act: async (page) => {
      await tap(page, /초대 ?코드/, false);
      await sheet(page);
      await page.getByRole("textbox", { name: "초대 코드" }).fill("A1B2C3");
      await tap(page, "코드로 참여하기");
      await page.getByText("코드를 확인하고 있어요!").waitFor();
    },
    // 키보드가 없어 시트 아래 여백이 홈 막대(34)만큼 더 있다.
    want: { "css=[role=dialog]": { height: 342 + 34 } },
  },
  {
    name: "create-1",
    path: "/challenges/new/daily",
    want: { "css=main h2": { y: 138 }, [button("다음")]: { y: 710 } },
  },
  {
    name: "create-2-typing",
    path: "/challenges/new/daily",
    act: async (page) => {
      await step2(page);
      await page.getByPlaceholder("매일 수행할 미션을 입력해 주세요").click();
      await page.waitForTimeout(400);
    },
    want: {
      "css=[data-slot=text-field] > div": {
        y: 260,
        height: 52,
        borderTopColor: "rgb(224, 224, 224)",
      },
    },
  },
  {
    name: "create-3",
    path: "/challenges/new/daily",
    height: 1000,
    act: async (page) => {
      await step3(page);
      await page.getByRole("switch").first().click();
      await page.waitForTimeout(300);
    },
    want: {
      "css=[role=switch]": { width: 38, height: 24 },
      "css=[role=switch] > span": { width: 16, height: 16 },
      "css=[data-slot=text-field] > div": { height: 80 },
    },
  },
  {
    name: "create-date",
    path: "/challenges/new/daily",
    act: async (page) => {
      await step3(page);
      await tap(page, /시작일/, false);
      await sheet(page);
    },
    want: {
      "css=[role=dialog]": { y: 250, height: 562 },
      "css=[role=dialog] [role=grid]": { width: 336 },
      "css=[role=dialog] [data-day]": { height: 44 },
      "css=[role=dialog] thead th": { width: 48, height: 16 },
      [button("선택")]: { y: 724 },
    },
  },
  {
    name: "create-date-picked",
    path: "/challenges/new/daily",
    act: async (page) => {
      await step3(page);
      await tap(page, /시작일/, false);
      await sheet(page);
      const day = page.getByRole("dialog").locator(`[data-day="${plus(2)}"] button`);
      if (!(await day.isVisible())) await tap(page, /다음 달|next/i, false);
      await day.click();
      await page.waitForTimeout(300);
    },
    want: {
      "css=[role=dialog] [aria-selected=true] button": {
        width: 36,
        height: 36,
        backgroundColor: "rgb(255, 99, 58)",
        fontWeight: "700",
      },
    },
  },
  {
    name: "create-leave",
    path: "/challenges/new/daily",
    act: async (page) => {
      await page.getByPlaceholder("챌린지 제목을 입력해주세요").fill("아침");
      await tap(page, /뒤로/, false);
      await page.waitForTimeout(400);
    },
    want: { "css=[role=alertdialog]": { width: 320, height: 194 } },
  },
  // 공용 부품을 같이 쓰는 다른 화면
  { name: "etc-profile-edit", path: "/my/edit", want: {} },
  { name: "etc-settings", path: "/settings", want: {} },
  { name: "etc-requests", path: "/challenges/8/manage/requests", want: {} },
  { name: "etc-records", path: "/my/challenges", want: {} },
  { name: "etc-points", path: "/my/points", want: {} },
  {
    name: "etc-detail-scrolled",
    path: "/challenges/1",
    act: async (page) => {
      await page.evaluate(() => window.scrollTo(0, 9999));
      await page.waitForTimeout(300);
    },
    want: {},
  },
  {
    // 커서가 없는 날짜 칸은 포커스를 테두리로 보인다.
    name: "etc-date-focus",
    path: "/challenges/6",
    held: true,
    act: async (page) => {
      await tap(page, /기간 다시 설정하기/, false);
      await page.locator("input[aria-haspopup=dialog]").first().focus();
      await page.waitForTimeout(300);
    },
    want: { "css=[data-slot=text-field] > div": { borderTopColor: "rgb(27, 28, 33)" } },
  },
  {
    name: "etc-cert-date",
    path: "/challenges/1",
    act: async (page) => {
      await page.getByRole("tab", { name: "인증", exact: true }).click();
      await tap(page, /날짜 선택/, false);
      await sheet(page);
    },
    want: {
      "css=[role=dialog]": { height: 562 },
      "css=[role=dialog] [aria-selected=true] button": { width: 36 },
    },
  },
  {
    name: "create-date-today",
    path: "/challenges/new/daily",
    act: async (page) => {
      await step3(page);
      await tap(page, /시작일/, false);
      await sheet(page);
      const day = page.getByRole("dialog").locator(`[data-day="${today}"]`);
      if (!(await day.isVisible())) await tap(page, /이전 달|previous/i, false);
      await day.waitFor();
    },
    want: {
      "css=[role=dialog]": { height: 562 },
      "css=[role=dialog] [data-today=true] button": {
        width: 36,
        height: 36,
        backgroundColor: "rgb(236, 236, 236)",
      },
    },
  },
];

const locate = (page, key) =>
  (/^(css|role)=/.test(key) ? page.locator(key) : page.getByText(key, { exact: true }))
    .filter({ visible: true })
    .first();

(async () => {
  if (out) mkdirSync(out, { recursive: true });
  const browser = await { chromium, webkit }[browserName].launch();
  let failed = 0;
  const queue = scenarios.filter((s) => !only || only.includes(s.name));
  const run = async (s) => {
    const { page, context } = await open(browser, s);
    const bad = [];
    try {
      await s.act?.(page);
      for (const [key, want] of Object.entries(s.want)) {
        const got = await locate(page, key).evaluate((el, props) => {
          const rect = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return Object.fromEntries(props.map((p) => [p, p in rect ? rect[p] : style[p]]));
        }, Object.keys(want));
        for (const [prop, value] of Object.entries(want)) {
          // 320px에서는 색·글자만 비교한다(줄바꿈으로 위치가 달라진다).
          if (width !== 375 && typeof value === "number") continue;
          const same =
            typeof value === "number" ? Math.abs(got[prop] - value) <= 1.01 : got[prop] === value;
          if (!same) bad.push(`${key} ${prop} ${got[prop]} (시안 ${value})`);
        }
      }
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
        bad.push("가로로 넘침");
    } catch (error) {
      bad.push(String(error).split("\n").slice(0, 4).join(" "));
    }
    if (out) await page.screenshot({ path: `${out}/${browserName}-${width}-${s.name}.png` });
    if (bad.length) failed++;
    console.log(
      `${bad.length ? "FAIL" : "ok  "} ${browserName} ${width} ${s.name} ${bad.join(" | ")}`,
    );
    await context.close();
  };
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let s; (s = queue.shift());) await run(s);
    }),
  );
  await browser.close();
  process.exitCode = failed ? 1 : 0;
})();
