// 웹 서버를 띄운 뒤 playwright-core와 브라우저가 설치된 환경에서 실행한다. API는 모두 모의 응답이다.
// PORT=3187 BROWSER=chromium|webkit WIDTH=375|320 OUT=캡처폴더 [ONLY=이름,이름] node check.cjs
// 팝업: 폭 320(좁은 화면은 양쪽 16 여백)·모서리 20·버튼 아래 20, 시트: 버튼 아래 40(홈 막대 34 기준)·딤 50% 한 겹.
const { mkdirSync } = require("node:fs");
const { chromium, webkit } = require("playwright-core");

const base = `http://localhost:${process.env.PORT ?? 3000}`;
const browserName = process.env.BROWSER ?? "chromium";
const width = Number(process.env.WIDTH ?? 375);
const out = process.env.OUT;
const only = process.env.ONLY?.split(",");
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const plus = (days) => new Date(Date.parse(today) + days * 864e5).toISOString().slice(0, 10);
const png = {
  name: "photo.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  ),
};

const challenge = (id, over = {}) => ({
  id,
  title: "아침 7시 기상",
  description: "아침을 함께 열어요",
  visibility: "PUBLIC",
  category: "LIFESTYLE",
  purpose: null,
  commonMission: "일어나서 시계 사진 찍기",
  verificationRules: "시계가 보이게 찍어요",
  expectations: null,
  status: "IN_PROGRESS",
  startDate: plus(-3),
  endDate: plus(10),
  capacity: 5,
  currentCount: 3,
  pointAmount: 0,
  myParticipationStatus: "ACTIVE",
  canApply: false,
  coverImageUrl: null,
  participants: [],
  ...over,
});
const recruiting = {
  status: "RECRUITING",
  startDate: plus(5),
  endDate: plus(20),
  canApply: true,
  myParticipationStatus: null,
};
const challenges = {
  1: challenge(1, { pointAmount: 1000 }), // 운영진 판정
  2: challenge(2), // 방장 판정(내가 팀원)
  3: challenge(3), // 방장 본인
  4: challenge(4, { ...recruiting, pointAmount: 1000 }),
  5: challenge(5),
  6: challenge(6, { status: "START_HELD", startDate: today, myParticipationStatus: "ACTIVE" }),
  8: challenge(8, { ...recruiting, canApply: false, myParticipationStatus: "ACTIVE" }),
};
const myRole = { 1: "MEMBER", 2: "MEMBER", 3: "HOST", 5: "HOST", 6: "HOST", 8: "HOST" };
const participation = (id) => ({
  ...challenges[id],
  participationId: id * 10,
  challengeId: Number(id),
  title: `${challenges[id].title} ${id}`,
  myRole: myRole[id],
  myStatus: "ACTIVE",
  challengeStatus: challenges[id].status,
  progressDay: 4,
  startHeld:
    id === "6"
      ? { currentCount: 1, minCount: 3, recruitDeadline: `${plus(1)}T12:00:00+09:00` }
      : null,
  teamAchievementRate: null,
  todayTeamCertifications: null,
  myTodayStatus: null,
  pendingJudgeCount: 1,
  replyDeadline: null,
});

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
  const state = { submitted: false, adRewarded: false, ...scenario.state };
  await page.addInitScript(
    ({ app, storage }) => {
      for (const [key, value] of Object.entries(storage ?? {})) localStorage.setItem(key, value);
      if (!app) return;
      const reply = (message) =>
        setTimeout(() => window.__onAppMessage?.(JSON.stringify(message)), 30);
      window.ReactNativeWebView = {
        postMessage(raw) {
          const message = JSON.parse(raw);
          if (message.type === "READY")
            reply({
              type: "APP_INFO",
              bridgeVersion: 3,
              appVersion: "1.0.0",
              features: app.features,
            });
          if (message.type === "GET_PUSH_PERMISSION")
            reply({ type: "PUSH_PERMISSION", status: app.permission });
          if (message.type === "REQUEST_PUSH_TOKEN")
            reply({ type: "PUSH_TOKEN", id: message.id, status: "denied", token: null });
          if (message.type === "SHOW_REWARDED_AD")
            reply({ type: "AD_RESULT", id: message.id, status: "rewarded" });
        },
      };
    },
    { app: scenario.app, storage: scenario.storage },
  );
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
    const post = request.method() === "POST";
    const ok = (data) => route.fulfill({ json: { success: true, data, error: null } });
    const fail = (status, code, message) =>
      route.fulfill({ status, json: { success: false, data: null, error: { code, message } } });
    if (scenario.anonymous && /^\/api\/(users\/me|auth)/.test(pathname))
      return fail(401, "UNAUTHORIZED", "로그인이 필요합니다.");
    if (pathname === "/api/users/me")
      return ok({
        userId: 1,
        email: null,
        nickname: "모락이",
        profileImageUrl: null,
        termsAgreed: true,
        marketingAgreed: false,
        onboarded: true,
        ...scenario.me,
      });
    if (pathname === "/api/users/1")
      return ok({
        userId: 1,
        nickname: "모락이",
        profileImageUrl: scenario.photo ? "/images/point-coin.svg" : null,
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
    if (pathname === "/api/users/me/participations")
      return ok({
        items: searchParams.get("status") ? [] : Object.keys(myRole).map(participation),
        nextCursor: null,
        hasNext: false,
      });
    if (pathname === "/api/points/me")
      return ok({
        balance: state.balance ?? 500,
        transactions: state.adRewarded
          ? [
              {
                id: 9,
                type: "GRANT",
                reason: "AD_REWARD",
                challengeTitle: null,
                amount: 500,
                balanceAfter: 1000,
                createdAt: new Date().toISOString(),
              },
            ]
          : [],
        nextCursor: null,
      });
    if (pathname === "/api/ads/remaining")
      return ok({ remainingToday: state.adLeft ?? 3, dailyLimit: 5 });
    if (pathname === "/api/ads/reward-sessions") {
      // 시청 전 내역 조회에 보상이 섞이지 않게 조금 늦게 지급한다.
      setTimeout(() => (state.adRewarded = true), 1000);
      return ok({ token: "mock", minWatchSeconds: 5, expiresAt: plus(1), remainingToday: 2 });
    }
    if (pathname === "/api/challenges")
      return post
        ? ok({ challengeId: 8, inviteCode: "A1B2C3" })
        : ok({ items: [], nextCursor: null, hasNext: false });
    const [, id, rest] = pathname.match(/^\/api\/challenges\/(\d+)\/?(.*)$/) ?? [];
    if (id && !rest) return ok(challenges[id]);
    if (rest === "certifications" && post) {
      if (state.closed) return fail(400, "CERTIFICATION_DATE_MISMATCH", "인증 날짜가 지났습니다.");
      state.submitted = true;
      return ok({
        certificationId: 1,
        certDate: today,
        status: "PENDING",
        submittedAt: new Date().toISOString(),
        imageUrl: null,
      });
    }
    if (rest === "certifications")
      return ok({
        certDate: today,
        items: state.submitted
          ? [
              {
                certificationId: 1,
                userId: 1,
                nickname: "모락이",
                profileImageUrl: null,
                role: myRole[id],
                status: "PENDING",
                submittedAt: new Date().toISOString(),
                imageUrl: null,
                mine: true,
                likeCount: 0,
                liked: false,
              },
            ]
          : [],
      });
    if (rest === "certifications/pending-judgments")
      return ok([
        {
          certificationId: 5,
          userId: 2,
          nickname: "산책대장",
          profileImageUrl: null,
          role: "MEMBER",
          certDate: today,
          submittedAt: new Date().toISOString(),
          judgeDueAt: `${plus(1)}T12:00:00+09:00`,
          imageUrl: null,
        },
      ]);
    if (rest === "participation-requests")
      return ok({
        items: [
          {
            participationId: 77,
            status: "PENDING",
            message: "열심히 할게요",
            appliedAt: new Date().toISOString(),
            applicant: {
              userId: 2,
              nickname: "산책대장",
              profileImageUrl: null,
              certificationRate: 80,
              morakiStage: 2,
              completedCount: 1,
              midwayFailCount: 0,
              medals: [],
            },
          },
        ],
      });
    return fail(403, "FORBIDDEN", "모의 응답이 없는 요청");
  });
  await page.goto(base + scenario.path, {
    waitUntil: scenario.autoClose ? "domcontentloaded" : "networkidle",
  });
  // 개발 서버의 하이드레이션 전에 입력하면 값이 사라진다.
  if (!scenario.autoClose) await page.waitForTimeout(1500);
  await page.addStyleTag({
    content:
      "nextjs-portal,.tsqd-parent-container{display:none!important}:root{--safe-area-bottom:34px!important}",
  });
  return { page, context, state };
}

const tap = (page, name, exact = true) =>
  page.getByRole("button", { name, exact }).filter({ visible: true }).first().click();
const pickPhoto = async (page) => {
  await page.getByRole("button", { name: "앨범", exact: true }).waitFor();
  await page.locator('input[type="file"]').first().setInputFiles(png);
  await page.getByRole("button", { name: "제출하기", exact: true }).waitFor();
};
const submitPhoto = async (page) => {
  await pickPhoto(page);
  await tap(page, "제출하기");
  await tap(page, "제출");
};
const adApp = { features: ["ad"], permission: "granted" };
const pickDay = async (page, date) => {
  const day = page.getByRole("dialog").locator(`[data-day="${date}"] button`);
  for (let i = 0; i < 3 && !(await day.count()); i++)
    await page.getByRole("dialog").locator("nav button").last().click();
  await day.click();
  await tap(page, /\. 선택$/);
  await page.getByRole("dialog").waitFor({ state: "detached" });
};
const fillStep1 = async (page) => {
  await page.getByPlaceholder("챌린지 제목을 입력해주세요").fill("아침 7시 기상");
  await page.getByPlaceholder("챌린지를 한 줄로 소개해 주세요").fill("아침을 함께 열어요");
};

// popup: 기대 높이(시안, null이면 시안 높이 없음), sheet: 맨 아래 버튼이 화면 아래까지 40
const scenarios = [
  {
    name: "no-result",
    path: "/challenges",
    popup: 194,
    act: async (page) => {
      await page.getByRole("textbox", { name: "챌린지 검색" }).fill("없는말");
      await page.keyboard.press("Enter");
    },
  },
  {
    name: "submit-confirm",
    path: "/challenges/2/certifications/new",
    popup: 194,
    act: async (page) => {
      await pickPhoto(page);
      await tap(page, "제출하기");
    },
  },
  {
    name: "submit-closed",
    path: "/challenges/2/certifications/new",
    state: { closed: true },
    popup: 194,
    wait: "마감되었어요",
    act: submitPhoto,
  },
  ...[
    ["done-staff", 1, "운영진"],
    ["done-host", 2, "방장이"],
    ["done-by-host", 3, "부방장이"],
  ].map(([name, id, wait]) => ({
    name,
    path: `/challenges/${id}/certifications/new`,
    popup: 310,
    wait,
    act: submitPhoto,
    after: async (page) => {
      await page.keyboard.press("Escape");
      await page.mouse.click(5, 5);
      await page.waitForTimeout(250);
      if (!(await page.getByText("제출했어요!").isVisible())) return "Esc·바깥으로 닫힘";
    },
  })),
  {
    name: "edit-leave",
    path: "/my/edit",
    popup: 192,
    focus: "계속 수정",
    act: async (page) => {
      await page.locator("input[type=text],input:not([type])").first().fill("새이름");
      await tap(page, /뒤로/, false);
    },
    after: async (page) => {
      await page.keyboard.press("Escape");
      await page.getByRole("alertdialog").waitFor({ state: "detached" });
      if (!page.url().endsWith("/my/edit")) return "Esc로 화면을 떠남";
    },
  },
  {
    name: "create-leave",
    path: "/challenges/new/daily",
    popup: 194,
    focus: "계속 작성",
    act: async (page) => {
      await fillStep1(page);
      await tap(page, /뒤로/, false);
    },
  },
  {
    name: "created",
    path: "/challenges/new/daily",
    popup: 418,
    wait: "내 챌린지 보기",
    act: async (page, shot) => {
      await tap(page, /카테고리/, false);
      await shot("sheet-category");
      await page.getByRole("dialog").getByText("운동", { exact: true }).click();
      await tap(page, "선택완료");
      await page.getByRole("dialog").waitFor({ state: "detached" });
      await fillStep1(page);
      await tap(page, "다음");
      await page.getByPlaceholder("매일 수행할 미션을 입력해 주세요").fill("시계 사진");
      await page.getByPlaceholder("예) 매일 아침 7시에 시계 사진 찍기").fill("시계가 보이게");
      await tap(page, "다음");
      await tap(page, /시작일/, false);
      await shot("sheet-period");
      await pickDay(page, plus(2));
      await tap(page, /종료일/, false);
      await pickDay(page, plus(12));
      await tap(page, /챌린지 (만들기|생성)|생성하기|만들기/, false);
    },
  },
  {
    name: "reject",
    path: "/challenges/3/manage/certifications",
    popup: 366,
    act: (page) => tap(page, "거절하기"),
    after: async (page) => {
      const confirm = page.getByRole("button", { name: "거절 확정" });
      if (await confirm.isEnabled()) return "사유가 비었는데 거절할 수 있음";
      await page.getByRole("textbox", { name: "거절 사유" }).fill("사진이 흐려요");
      if (await confirm.isDisabled()) return "사유를 적어도 거절할 수 없음";
    },
  },
  {
    name: "request-approve",
    path: "/challenges/8/manage/requests",
    popup: null,
    act: (page) => tap(page, "승인하기"),
  },
  {
    name: "request-reject",
    path: "/challenges/8/manage/requests",
    popup: null,
    act: (page) => tap(page, "거절하기"),
  },
  {
    name: "ad-confirm",
    path: "/my/points",
    app: adApp,
    popup: 198,
    gap: 16,
    act: (page) => tap(page, /광고/, false),
  },
  {
    name: "ad-limit",
    path: "/my/points",
    app: adApp,
    state: { adLeft: 0 },
    popup: 248,
    act: async (page) => {
      await page.getByText(/5\/5/).first().waitFor();
      await tap(page, /광고/, false);
    },
  },
  {
    name: "ad-success",
    path: "/my/points",
    app: adApp,
    popup: 290,
    wait: "받았어요!",
    act: async (page) => {
      await tap(page, /광고/, false);
      await tap(page, "광고 보기");
    },
  },
  {
    name: "ad-over-sheet",
    path: "/challenges/4",
    app: adApp,
    popup: 198,
    gap: 16,
    act: async (page, shot) => {
      await tap(page, "참여 신청하기");
      await shot("sheet-apply");
      await tap(page, "다음");
      await page.getByText("부족", { exact: true }).waitFor();
      await shot("sheet-apply-confirm");
      await page.getByRole("dialog").getByRole("button", { name: /광고/ }).click();
    },
  },
  {
    name: "push-prompt",
    path: "/challenges",
    app: { features: ["push", "pushPermission"], permission: "undetermined" },
    popup: 274,
    act: async () => {},
  },
  {
    name: "push-denied",
    path: "/settings",
    app: { features: ["push", "pushPermission"], permission: "denied" },
    storage: { "morak:push-prompt-seen": "1" },
    popup: 194,
    act: async () => {},
  },
  {
    name: "signup-point",
    path: "/",
    storage: { "morak:signup-point-notice:1": "pending" },
    popup: null,
    noButton: true,
    autoClose: true, // 2초 뒤 저절로 닫힌다
    act: async () => {},
  },
  {
    name: "discard",
    path: "/challenges/6",
    popup: null,
    act: (page) => tap(page, /폐기/, false),
  },
  {
    name: "login-required",
    path: "/challenges",
    anonymous: true,
    popup: null,
    act: (page) =>
      page
        .getByRole("link", { name: /만들기/ })
        .first()
        .click(),
  },
  { name: "invite-code", path: "/", dimOnly: true, act: (page) => tap(page, /초대 ?코드/, false) },
  {
    name: "sheet-terms",
    path: "/login?step=terms",
    me: { termsAgreed: false, onboarded: false },
    sheet: true,
    act: async () => {},
  },
  {
    name: "sheet-filter",
    path: "/challenges",
    sheet: true,
    act: (page) => tap(page, /통합 필터/, false),
  },
  {
    name: "sheet-repick",
    path: "/challenges/2/certifications/new",
    sheet: true,
    act: async (page) => {
      await pickPhoto(page);
      await tap(page, "다시찍기");
    },
  },
  {
    name: "sheet-photo-menu",
    path: "/my/edit",
    photo: true,
    sheet: true,
    act: (page) => tap(page, "프로필 사진 변경"),
  },
  {
    name: "sheet-photo-preview",
    path: "/my/edit",
    sheet: true,
    act: async (page) => {
      await page.getByRole("button", { name: "프로필 사진 변경" }).waitFor();
      await page.locator('input[type="file"]').first().setInputFiles(png);
    },
  },
  {
    name: "sheet-manage-picker",
    path: "/challenges/3/manage/certifications",
    sheet: true,
    act: (page) => tap(page, /다른 챌린지 선택/, false),
  },
  {
    name: "sheet-cert-date",
    path: "/challenges/2",
    sheet: true,
    act: async (page) => {
      await page.getByRole("tab", { name: "인증", exact: true }).click();
      await tap(page, /날짜 선택/, false);
    },
  },
];

const measure = (page) =>
  page.evaluate(() => {
    const visible = (el) => el.getClientRects().length > 0;
    const dialog = [...document.querySelectorAll("[role=alertdialog],[role=dialog]")]
      .filter(visible)
      .at(-1);
    if (!dialog) return null;
    const rect = dialog.getBoundingClientRect();
    const buttons = [...dialog.querySelectorAll("button,a")].filter(visible);
    const bottom = Math.max(...buttons.map((b) => b.getBoundingClientRect().bottom));
    const dims = [...document.querySelectorAll("*")]
      .filter((el) => {
        const style = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        return (
          style.position === "fixed" &&
          box.width >= innerWidth &&
          box.height >= innerHeight &&
          !/^rgba\(0, 0, 0, 0\)$|transparent|\/ 0\)/.test(style.backgroundColor)
        );
      })
      .map((el) => getComputedStyle(el).backgroundColor);
    return {
      x: rect.x,
      width: rect.width,
      height: Math.round(rect.height * 10) / 10,
      radius: getComputedStyle(dialog).borderTopLeftRadius,
      gap: Math.round((rect.bottom - bottom) * 10) / 10,
      centered: Math.abs(rect.y + rect.height / 2 - innerHeight / 2) < 1.5,
      buttonY: Math.max(...buttons.map((b) => b.getBoundingClientRect().y)),
      fromScreenBottom: innerHeight - bottom,
      clipped: [dialog, ...buttons].some((el) => el.scrollWidth > el.clientWidth + 1),
      overflowX: document.documentElement.scrollWidth > innerWidth,
      scrolls: dialog.scrollHeight > dialog.clientHeight + 1,
      dims,
      focus: document.activeElement?.textContent?.trim().slice(0, 20),
    };
  });

function judge(m, s) {
  if (!m) return ["열리지 않음"];
  const bad = [];
  if (m.dims.length !== 1 || !/0\.5\)|\/ 0\.5/.test(m.dims[0]))
    bad.push(`딤 ${m.dims.join(" + ")}`);
  if (m.clipped || m.overflowX) bad.push("가로로 넘침");
  if (s.dimOnly) return bad;
  if (s.sheet) {
    if (Math.abs(m.fromScreenBottom - 40) > 0.6) bad.push(`버튼 아래 ${m.fromScreenBottom}`);
    return bad;
  }
  if (m.width !== Math.min(320, width - 32)) bad.push(`폭 ${m.width}`);
  if (m.radius !== "20px") bad.push(`모서리 ${m.radius}`);
  if (!m.centered) bad.push("가운데 아님");
  if (width === 375 && s.popup && Math.abs(m.height - s.popup) > 2)
    bad.push(`높이 ${m.height} (시안 ${s.popup})`);
  if (!s.noButton && s.name !== "created" && Math.abs(m.gap - (s.gap ?? 20)) > 0.6)
    bad.push(`버튼 아래 ${m.gap}`);
  if (s.focus && m.focus !== s.focus) bad.push(`포커스 ${m.focus}`);
  return bad;
}

(async () => {
  if (out) mkdirSync(out, { recursive: true });
  const browser = await { chromium, webkit }[browserName].launch();
  let failed = 0;
  const report = (name, m, bad) => {
    if (bad.length) failed++;
    const size = m
      ? `${m.width}x${m.height} 아래 ${m.gap} 화면아래 ${m.fromScreenBottom} y ${m.buttonY}`
      : "";
    console.log(
      `${bad.length ? "FAIL" : "ok  "} ${browserName} ${width} ${name} ${size} ${bad.join(", ")}`,
    );
  };
  const run = async (s) => {
    const { page, context } = await open(browser, s);
    page.setDefaultTimeout(10_000);
    const settle = async () => {
      await page
        .locator("[role=alertdialog],[role=dialog]")
        .filter({ visible: true })
        .last()
        .waitFor();
      await page.waitForTimeout(700);
    };
    const save = (name) =>
      out && page.screenshot({ path: `${out}/${browserName}-${width}-${name}.png` });
    const sheetShot = async (name) => {
      await settle();
      const m = await measure(page);
      report(name, m, judge(m, { sheet: true }));
      await save(name);
    };
    try {
      await s.act(page, sheetShot);
      if (s.wait) await page.getByText(s.wait).filter({ visible: true }).first().waitFor();
      await settle();
      const m = await measure(page);
      const bad = judge(m, s);
      await save(s.name);
      const extra = await s.after?.(page);
      report(s.name, m, extra ? [...bad, extra] : bad);
    } catch (error) {
      await save(`error-${s.name}`);
      report(s.name, null, [String(error).split("\n").slice(0, 3).join(" ")]);
    }
    await context.close();
  };
  const queue = scenarios.filter((s) => !only || only.includes(s.name));
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let s; (s = queue.shift());) await run(s);
    }),
  );
  await browser.close();
  process.exitCode = failed ? 1 : 0;
})();
