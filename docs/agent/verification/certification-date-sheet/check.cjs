// 로컬 웹 서버를 띄운 뒤 playwright-core와 Chromium이 설치된 환경에서 node --test check.cjs
// PORT로 로컬 포트를 지정한다. BROWSER=webkit이면 WebKit으로, CAPTURE=1이면 캡처와 함께 실행한다.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { chromium, webkit } = require("playwright-core");

const url = `http://127.0.0.1:${process.env.PORT ?? 3000}`;
const day = (date) => `[data-day="${date}"]`;
const button = (page, name) => page.getByRole("button", { name, exact: true });

async function openFeed(t, ended = false) {
  const browser = await (process.env.BROWSER === "webkit" ? webkit : chromium).launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
    locale: "ko-KR",
    timezoneId: "America/Los_Angeles",
    serviceWorkers: "block",
  });
  // 기기에서는 아직 20일이어도 한국 날짜 21일까지 선택할 수 있어야 한다.
  await page.clock.setFixedTime(new Date("2026-10-21T08:30:00+09:00"));
  const dates = [];
  await page.route("**/*", (route) => {
    const { origin, pathname, searchParams } = new URL(route.request().url());
    if (origin !== url) return route.abort();
    if (!pathname.startsWith("/api/")) return route.continue();
    const ok = (data) => route.fulfill({ json: { success: true, data, error: null } });
    if (pathname === "/api/challenges/424") {
      return ok({
        id: 424,
        title: "매일 아침 산책",
        visibility: "PUBLIC",
        description: "아침에 함께 걸어요",
        commonMission: "아침 산책 사진 올리기",
        status: ended ? "ENDED" : "IN_PROGRESS",
        myParticipationStatus: ended ? "COMPLETED" : "ACTIVE",
        startDate: ended ? "2026-10-05" : "2026-09-25",
        endDate: ended ? "2026-10-15" : "2026-10-31",
        currentCount: 3,
        capacity: 5,
        pointAmount: 0,
      });
    }
    if (pathname === "/api/challenges/424/certifications") {
      const certDate = searchParams.get("date");
      dates.push(certDate);
      return ok({
        certDate,
        items: [
          {
            certificationId: 7,
            userId: 2,
            role: "MEMBER",
            status: "APPROVED",
            nickname: certDate === "2026-10-21" ? "산책대장" : "아침햇살",
            profileImageUrl: null,
            imageUrl: "/images/morak-welcome.svg",
            submittedAt: certDate + "T07:30:00+09:00",
            mine: false,
            liked: false,
            likeCount: 2,
          },
        ],
      });
    }
    if (pathname === "/api/users/me") return ok({ userId: 1, onboarded: true });
    return route.fulfill({
      status: 403,
      json: { success: false, error: { code: "FORBIDDEN", message: "접근 제한" } },
    });
  });
  await page.goto(url + "/challenges/424");
  await page.addStyleTag({
    content: "nextjs-portal, .tsqd-parent-container { display: none !important }",
  });
  await page.getByRole("tab", { name: "인증", exact: true }).tap();
  await page.locator("ul[aria-label$='인증'] article").waitFor();
  return { page, dates };
}

test("선택완료로만 피드를 바꾸고 화살표로 하루씩 이동한다", async (t) => {
  const { page, dates } = await openFeed(t);
  const trigger = page.getByRole("button", { name: /날짜 선택/ });
  const sheet = page.getByRole("dialog", { name: "날짜 선택" });
  const prev = button(page, "이전 날짜");
  const next = button(page, "다음 날짜");
  const select = (date) => sheet.locator(day(date) + " button").tap();
  const selected = () => sheet.locator("[data-selected]").getAttribute("data-day");
  const backToFeed = () => sheet.waitFor({ state: "detached" });
  const capture = async (name) => {
    if (!process.env.CAPTURE) return;
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: __dirname + "/" + name + ".png", animations: "disabled" });
  };
  assert.ok(await next.isDisabled());
  await capture("feed");
  await trigger.tap();
  assert.equal(await selected(), "2026-10-21");
  assert.ok(await sheet.locator(day("2026-10-22") + " button").isDisabled());
  await capture("today");
  await select("2026-10-07");
  assert.equal(await selected(), "2026-10-07");
  await button(sheet, "닫기").tap();
  await backToFeed();
  assert.deepEqual(dates, ["2026-10-21"]);

  await trigger.tap();
  assert.equal(await selected(), "2026-10-21");
  await sheet.locator("nav button").first().tap();
  assert.ok(await sheet.locator(day("2026-09-24") + " button").isDisabled());
  await select("2026-09-25");
  assert.equal(await selected(), "2026-09-25");
  await capture("sheet");
  assert.deepEqual(dates, ["2026-10-21"]);
  await button(sheet, "선택완료").tap();
  await backToFeed();
  await page.getByText("아침햇살").waitFor();
  assert.ok(await prev.isDisabled());
  assert.match(await trigger.innerText(), /9월 25일/);
  await capture("applied");
  await next.tap();
  await page.getByRole("list", { name: /9월 26일/ }).waitFor();
  await prev.tap();
  await page.getByRole("list", { name: /9월 25일/ }).waitFor();
  assert.deepEqual(dates, ["2026-10-21", "2026-09-25", "2026-09-26"]);
});

test("종료된 챌린지는 종료일까지 선택할 수 있고 Esc로 닫으면 피드를 유지한다", async (t) => {
  const { page, dates } = await openFeed(t, true);
  const trigger = page.getByRole("button", { name: /날짜 선택/ });
  await trigger.click();
  const sheet = page.getByRole("dialog", { name: "날짜 선택" });
  await sheet.waitFor();
  assert.equal(await sheet.locator("nav button[aria-disabled=true]").count(), 2);
  assert.ok(await sheet.locator(day("2026-10-16") + " button").isDisabled());
  assert.ok(await sheet.locator(day("2026-10-15") + " button").isEnabled());
  if (process.env.CAPTURE)
    await page.screenshot({ path: __dirname + "/ended.png", animations: "disabled" });
  await sheet.locator(day("2026-10-05") + " button").click();
  await page.keyboard.press("Escape");
  await sheet.waitFor({ state: "detached" });
  assert.match(await trigger.innerText(), /10월 15일/);
  assert.deepEqual(dates, ["2026-10-15"]);
});
