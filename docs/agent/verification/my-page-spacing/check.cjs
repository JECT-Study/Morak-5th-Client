// 웹 서버를 띄운 뒤 playwright-core와 브라우저가 설치된 환경에서 실행한다. API는 모두 모의 응답이다.
// PORT=3191 BROWSER=chromium|webkit WIDTH=375|320 OUT=캡처폴더 [ONLY=이름,이름] [DUMP=1] node check.cjs
const { mkdirSync } = require("node:fs");
const { chromium, webkit } = require("playwright-core");

const base = `http://localhost:${process.env.PORT ?? 3000}`;
const browserName = process.env.BROWSER ?? "chromium";
const width = Number(process.env.WIDTH ?? 375);
const out = process.env.OUT;
const only = process.env.ONLY?.split(",");
const day = (days) => new Date(Date.now() + 9 * 3600e3 + days * 864e5).toISOString().slice(0, 10);

const challenge = {
  id: 4,
  title: "아침 7시 기상",
  description: "아침을 함께 열어요",
  visibility: "PUBLIC",
  category: "LIFESTYLE",
  purpose: null,
  commonMission: "일어나서 시계 사진 찍기",
  verificationRules: "시계가 보이게 찍어요",
  expectations: null,
  status: "RECRUITING",
  startDate: day(5),
  endDate: day(20),
  capacity: 5,
  currentCount: 3,
  pointAmount: 3500,
  myParticipationStatus: null,
  canApply: true,
  coverImageUrl: null,
  participants: [],
};
const pending = {
  ...challenge,
  participationId: 40,
  challengeId: 4,
  title: "매일 아침 6시 기상 인증",
  myRole: "MEMBER",
  myStatus: "PENDING",
  challengeStatus: "RECRUITING",
  progressDay: null,
  startHeld: null,
  teamAchievementRate: null,
  todayTeamCertifications: null,
  myTodayStatus: null,
  pendingJudgeCount: 0,
  replyDeadline: null,
};
const points = [
  ["GRANT", "ATTENDANCE", null, 100],
  ["DEPOSIT", null, "매일 아침 6시 기상 인증", -5000],
  ["SETTLE", null, "매일 아침 6시 기상 인증", 4250],
  ["GRANT", "AD_REWARD", null, 500],
  ["GRANT", "SIGNUP_GIFT", null, 10000],
].map(([type, reason, challengeTitle, amount], i) => ({
  id: 9 - i,
  type,
  reason,
  challengeTitle,
  amount,
  balanceAfter: 4250,
  createdAt: `2026-12-0${5 - i}T03:00:00Z`,
}));
const woods = [
  { id: 2, type: "SETTLE", challengeTitle: "매일 아침 6시 기상 인증", amount: 100 },
  { id: 1, type: "SPEND", challengeTitle: null, amount: -300 },
].map((item) => ({ ...item, balanceAfter: 750, createdAt: "2026-12-02T03:00:00Z" }));

async function open(browser, scenario) {
  const context = await browser.newContext({
    viewport: { width, height: scenario.height ?? 812 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
    serviceWorkers: "block",
  });
  if (!scenario.anonymous)
    await context.addCookies([{ name: "access_token", value: "mock", url: base }]);
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  let adRewarded = false;
  await page.addInitScript((app) => {
    if (!app) return;
    const reply = (message) =>
      setTimeout(() => window.__onAppMessage?.(JSON.stringify(message)), 30);
    window.ReactNativeWebView = {
      postMessage(raw) {
        const message = JSON.parse(raw);
        if (message.type === "READY")
          reply({ type: "APP_INFO", bridgeVersion: 3, appVersion: "1.0.0", features: ["ad"] });
        if (message.type === "SHOW_REWARDED_AD")
          reply({ type: "AD_RESULT", id: message.id, status: "rewarded" });
      },
    };
  }, scenario.app);
  await page.route("**/*", async (route) => {
    const request = route.request();
    const { origin, pathname, searchParams, protocol } = new URL(request.url());
    if (protocol === "blob:" || protocol === "data:") return route.continue();
    if (origin !== base) return route.abort();
    if (!pathname.startsWith("/api/")) return route.continue();
    const ok = (data) => route.fulfill({ json: { success: true, data, error: null } });
    const fail = (status, code) =>
      route.fulfill({
        status,
        json: { success: false, data: null, error: { code, message: "모의 응답" } },
      });
    if (scenario.anonymous) return fail(401, "UNAUTHORIZED");
    const record = scenario.stage
      ? {
          // 표시 인증률은 일부러 단계와 어긋난 30%로 두어 화면이 단계를 다시 계산하지 않는지 본다.
          certificationRate: scenario.rate ?? 30,
          morakiStage: scenario.stage,
          hasCertificationRecord: true,
          completedCount: 1,
          midwayFailCount: 3,
        }
      : {
          certificationRate: null,
          morakiStage: null,
          hasCertificationRecord: false,
          completedCount: 0,
          midwayFailCount: 0,
        };
    switch (pathname) {
      case "/api/users/me":
        return ok({
          userId: 1,
          email: null,
          nickname: "고구마깡",
          profileImageUrl: null,
          termsAgreed: true,
          marketingAgreed: false,
          onboarded: true,
        });
      case "/api/users/1":
        if (request.method() !== "GET") return ok(null);
        return ok({
          userId: 1,
          nickname: "고구마깡",
          profileImageUrl: null,
          bio: "아자아자파이팅입니다아",
          profileLinkUrl: "https://link.link/momomo",
          interests: ["STUDY"],
          medals: [],
          ...record,
        });
      case "/api/users/me/records":
        return ok(record);
      case "/api/users/1/medals":
        return ok({ medals: [] });
      case "/api/users/me/medals":
        return ok({
          earnedCount: scenario.stage ? 1 : 0,
          medals: Array.from({ length: 9 }, (_, i) => ({
            code: `M${i}`,
            category: "A",
            level: 1,
            name: "첫 완주",
            iconUrl: null,
            threshold: 1,
            description: "",
            earned: i === 0,
            earnedAt: null,
          })),
        });
      case "/api/users/me/participations":
        return ok({
          items: searchParams.get("status") === "PENDING" ? [pending] : [],
          nextCursor: null,
          hasNext: false,
        });
      case "/api/points/me":
        return ok({
          balance: scenario.balance ?? 4250,
          transactions: adRewarded
            ? [{ ...points[3], id: 99, createdAt: new Date().toISOString() }, ...points]
            : points,
          nextCursor: null,
        });
      case "/api/woods/me/balance":
        return ok({ balance: 750 });
      case "/api/woods/me/transactions":
        return ok({ balance: 750, transactions: woods, nextCursor: null });
      case "/api/ads/remaining":
        return ok({ remainingToday: scenario.adLeft ?? 3, dailyLimit: 5 });
      case "/api/ads/reward-sessions":
        // 시청 전 내역 조회에 보상이 섞이지 않게 조금 늦게 지급한다.
        setTimeout(() => (adRewarded = true), 800);
        return ok({ token: "mock", minWatchSeconds: 5, expiresAt: day(1), remainingToday: 2 });
      case "/api/challenges/4":
        return ok(challenge);
    }
    return fail(403, "FORBIDDEN");
  });
  await page.goto(base + scenario.path, { waitUntil: "domcontentloaded" });
  // 시안의 상태바 44, 홈 막대 34.
  await page.addStyleTag({
    content:
      "nextjs-portal,.tsqd-parent-container{display:none!important}:root{--safe-area-top:44px!important;--safe-area-bottom:34px!important}",
  });
  if (scenario.ready) await page.getByText(scenario.ready).first().waitFor({ timeout: 40000 });
  await page.waitForTimeout(700);
  return { page, context };
}

const tap = (page, name) =>
  page.getByRole("button", { name }).filter({ visible: true }).first().click();
const openShort = async (page) => {
  await tap(page, "참여 신청하기");
  await tap(page, "다음");
  await page.getByText("걸어야 할 포인트").waitFor();
};
const history = { path: "/my/points", ready: "가입 환영 포인트", app: true };
const short = {
  path: "/challenges/4",
  ready: "참여 신청하기",
  app: true,
  balance: 2000,
  height: 848,
};
const adOpen = (page) => tap(page, /광고 보고 500P/);
const adDone = async (page) => {
  await adOpen(page);
  await tap(page, "광고 보기");
  await page.getByText("+500P 받았어요!").waitFor({ timeout: 15000 });
};

const scenarios = [
  ...[1, 2, 3, 4, 5].map((stage) => ({
    name: `stage-${stage}`,
    path: "/my",
    ready: "승인 대기 중인 신청",
    stage,
    height: 1379,
    after: async (page) => {
      const hero = await page
        .locator("section[aria-labelledby=record-title] img")
        .first()
        .getAttribute("src");
      await tap(page, "개인 인증률 설명");
      const mine = page.getByRole("dialog").locator("li[aria-current]");
      await mine.waitFor();
      const inSheet = await mine.locator("img").getAttribute("src");
      const file = (src) => decodeURIComponent(src).match(/morak-stage-\d\.svg/)?.[0];
      if (!file(hero) || file(hero) !== file(inSheet) || !file(hero).includes(stage))
        return `홈 ${hero} / 시트 ${inSheet}`;
      return null;
    },
  })),
  { name: "empty", path: "/my", ready: "승인 대기 중인 신청", height: 1379 },
  { name: "guest", path: "/my", ready: "로그인이 필요해요!", anonymous: true },
  { name: "medals", path: "/my/medals", ready: "메달 획득", stage: 1 },
  { name: "medals-empty", path: "/my/medals", ready: "첫 메달을" },
  { name: "edit", path: "/my/edit", ready: "관심 분야", height: 840 },
  {
    name: "edit-saved",
    path: "/my/edit",
    ready: "관심 분야",
    height: 840,
    act: async (page) => {
      await page.getByRole("textbox", { name: /닉네임/ }).fill("새우깡");
      await tap(page, "변경 사항 저장");
      const toast = page.getByText("변경 사항이 저장되었어요!");
      await toast.waitFor();
      const { y } = await toast.boundingBox();
      if (Math.abs(y - 682) > 1) throw new Error(`토스트 y=${y}, 시안 682`);
    },
  },
  { name: "settings", path: "/settings", ready: "회원 탈퇴" },
  { name: "terms", path: "/terms/service", ready: "이용약관" },
  { name: "withdrawal", path: "/settings/withdrawal", ready: "회원 탈퇴 안내" },
  { name: "points", ...history },
  { name: "woods", ...history, act: (page) => page.getByRole("tab", { name: "장작" }).click() },
  { name: "ad-confirm", ...history, act: adOpen },
  { name: "ad-limit", ...history, adLeft: 0, act: adOpen },
  { name: "ad-done", ...history, act: adDone },
  { name: "shop", path: "/shop", ready: "Coming Soon" },
  { name: "not-found", path: "/no-such-page", ready: "페이지를 찾을 수 없어요" },
  { name: "short", ...short, act: openShort },
  {
    name: "short-confirm",
    ...short,
    act: async (page) => {
      await openShort(page);
      await adOpen(page);
    },
  },
  {
    name: "short-done",
    ...short,
    act: async (page) => {
      await openShort(page);
      await adDone(page);
    },
  },
];

const dump = (page) =>
  page.evaluate(() => {
    const lines = [];
    const round = (n) => Math.round(n * 10) / 10;
    for (const el of document.querySelectorAll("body *")) {
      if (!el.checkVisibility()) continue;
      const text = [...el.childNodes]
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent.trim())
        .join("");
      const r = el.getBoundingClientRect();
      const boxed = el.matches(
        "button,a,img,svg,header,li,input,[role=dialog],[role=alertdialog],section",
      );
      if ((!text && !boxed) || r.width < 2 || r.top > innerHeight) continue;
      const s = getComputedStyle(el);
      lines.push(
        `${round(r.x)},${round(r.y)},${round(r.width)},${round(r.height)} ${el.tagName} ${text.slice(0, 24)} ${text ? `${s.fontSize}/${s.fontWeight} ${s.color}` : ""}`,
      );
    }
    return lines.join("\n");
  });

(async () => {
  const browser = await { chromium, webkit }[browserName].launch();
  if (out) mkdirSync(out, { recursive: true });
  const queue = scenarios.filter(({ name }) => !only || only.includes(name));
  let failed = 0;
  const worker = async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
      let context;
      try {
        const opened = await open(browser, s);
        context = opened.context;
        const { page } = opened;
        await s.act?.(page);
        await page.waitForTimeout(500);
        if (process.env.DUMP) console.log(`## ${s.name}\n${await dump(page)}`);
        const shot = (name) =>
          out && page.screenshot({ path: `${out}/${name}-${browserName}-${width}.png` });
        await shot(s.name);
        const problems = [];
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        if (overflow > 0) problems.push(`가로로 ${overflow}px 넘침`);
        if (s.after) {
          const problem = await s.after(page);
          if (problem) problems.push(problem);
          await page.waitForTimeout(500);
          await shot(`${s.name}-sheet`);
        }
        if (problems.length) failed++;
        console.log(problems.length ? "FAIL" : "ok", s.name, problems.join(", "));
      } catch (error) {
        failed++;
        console.log("FAIL", s.name, String(error).split("\n")[0]);
      } finally {
        await context?.close();
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  await browser.close();
  process.exitCode = failed ? 1 : 0;
})();
