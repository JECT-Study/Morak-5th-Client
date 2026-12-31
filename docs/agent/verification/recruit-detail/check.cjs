// 로컬 웹 서버와 playwright-core 필요. PORT=3000 BROWSER=chromium|webkit WIDTH=375|320 node check.cjs
const assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright-core");

const base = `http://127.0.0.1:${Number(process.env.PORT || 3000)}`;
const challenge = {
  id: 42,
  title: "아침 기상 인증",
  category: "LIFESTYLE",
  visibility: "PRIVATE",
  status: "IN_PROGRESS",
  myParticipationStatus: "ACTIVE",
  startDate: "2026-12-20",
  endDate: "2027-01-16",
  capacity: 10,
  currentCount: 3,
  commonMission: "시계 사진 찍기",
  participants: [],
  pointAmount: 0,
  canApply: false,
};

async function check(browser) {
  const page = await browser.newPage({
    viewport: { width: Number(process.env.WIDTH || 375), height: 812 },
    serviceWorkers: "block",
  });
  await page.context().addCookies([{ name: "access_token", value: "mock", url: base }]);
  let myRole;
  let pendingJudgeCount;
  await page.route("**/*", (route) => {
    const { origin, pathname, searchParams } = new URL(route.request().url());
    if (origin !== base || route.request().method() !== "GET") return route.abort();
    if (!pathname.startsWith("/api/")) return route.continue();
    const ok = (data) => route.fulfill({ json: { success: true, data, error: null } });
    switch (pathname) {
      case "/api/users/me":
        return ok({ userId: 1, nickname: "모락이", onboarded: true, termsAgreed: true });
      case "/api/challenges":
        return ok({
          items: searchParams.has("keyword")
            ? []
            : [{ ...challenge, visibility: "PUBLIC", status: "RECRUITING" }],
          hasNext: false,
          nextCursor: null,
        });
      case "/api/challenges/42":
        return ok(challenge);
      case "/api/users/me/participations":
        return ok({ items: [{ challengeId: 42, myRole, pendingJudgeCount }] });
      case "/api/challenges/42/participation-requests":
        return ok({ items: [{ participationId: 5, status: "PENDING" }] });
      default:
        return route.fulfill({ status: 404, json: { success: false, data: null } });
    }
  });

  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.goto(`${base}/challenges`);
  await page.getByText("총 1개").waitFor();
  const search = page.getByLabel("챌린지 검색", { exact: true });
  await search.fill("검색 결과 없음");
  await search.press("Enter");
  await button("다시 검색하기").click();
  await page.waitForURL(`${base}/challenges`);
  await page.waitForFunction(
    () => document.activeElement?.getAttribute("aria-label") === "챌린지 검색",
  );
  assert.equal(await search.inputValue(), "");
  await search.press("Escape");

  // 미선택과 0P는 손잡이 위치가 같지만 눈금 강조와 적용 결과가 다르다.
  await button("포인트").click();
  const dialog = page.getByRole("dialog");
  const zero = dialog.getByText("0P", { exact: true });
  const tickColor = (tick) => tick.evaluate((el) => getComputedStyle(el).color);
  const neutral = await tickColor(dialog.getByText("1,000", { exact: true }));
  assert.equal(await tickColor(zero), neutral);
  assert.ok(await button("선택완료").isDisabled());
  await dialog.getByRole("slider").press("Home");
  assert.notEqual(await tickColor(zero), neutral);
  await button("선택완료").click();
  await page.waitForURL(/maxPoint=0/);
  assert.equal(await button("포인트").getAttribute("aria-pressed"), "true");

  for ([myRole, pendingJudgeCount] of [
    ["HOST", 2],
    ["DEPUTY", 3],
    ["HOST", 0],
    ["DEPUTY", null],
    ["MEMBER", 2],
  ]) {
    await page.goto(`${base}/challenges/42`, { waitUntil: "networkidle" });
    await button("더보기").click();
    const menu = page.getByRole("menu");
    await menu.waitFor();
    const counts = await menu.locator("[aria-label^=대기]").allTextContents();
    const expected = myRole === "HOST" ? ["1"] : [];
    if (myRole !== "MEMBER" && pendingJudgeCount) expected.push(String(pendingJudgeCount));
    assert.deepEqual(counts, expected, `${myRole} / ${pendingJudgeCount}`);
    assert.equal(await menu.getByText("공유하기").getAttribute("aria-disabled"), "true");
  }
}

(async () => {
  const browser = await (process.env.BROWSER === "webkit" ? webkit : chromium).launch();
  try {
    await check(browser);
    console.log("검색 재시도, 포인트 미선택·0P, 관리 배지와 비공개 공유 확인 완료");
  } finally {
    await browser.close();
  }
})();
