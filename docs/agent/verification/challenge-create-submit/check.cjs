// 웹 개발 서버를 띄운 뒤 별도 폴더에 이 파일을 복사해 실행한다.
// npm install --no-save playwright-core && npx playwright-core install chromium && node --test check.cjs
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { chromium } = require("playwright-core");

test("입력을 마치고 2단계에 돌아와도 생성 버튼을 눌러야 한 번만 개설한다", async (t) => {
  const url = `http://127.0.0.1:${process.env.PORT ?? 3000}`;
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
    isMobile: true,
    hasTouch: true,
  });
  await page.context().addCookies([
    { name: "access_token", value: "test", url },
    { name: "has_session", value: "1", url },
  ]);
  let posts = 0;
  await page.route("**/api/**", (route) => {
    const req = route.request();
    const create = req.method() === "POST" && req.url() === url + "/api/challenges";
    if (create) posts++;
    const data = create
      ? { challengeId: 387, inviteCode: "TEST37" }
      : { userId: 1, onboarded: true };
    return route.fulfill({ json: { success: true, data, error: null } });
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const next = button("다음");
  const create = button("챌린지 생성하기");
  await page.goto(url + "/challenges/new/daily");
  // 375px에서 개발 서버의 "Cache disabled" 배지가 다음 버튼 가운데를 가린다.
  await page.addStyleTag({ content: "nextjs-portal { pointer-events: none !important }" });
  await page.waitForURL((u) => u.searchParams.get("step") === "1");
  await page.getByText("카테고리를 선택해주세요.").click();
  await button("운동").click();
  await button("선택완료").click();
  await page.getByLabel("챌린지 제목").fill("아침 산책");
  await page.getByLabel("한줄 소개").fill("매일 함께 걸어요");
  await next.click();
  await page.getByLabel("미션").fill("아침에 20분 걷기");
  const rules = page.getByLabel("인증 방법");
  await rules.fill("걸음 수 캡처");
  await next.click();
  for (const date of ["시작일", "종료일"]) {
    await button(date + " 선택").click();
    await page
      .locator('[role="gridcell"] button:enabled:not([aria-disabled="true"])')
      .first()
      .click();
    await page.getByRole("button", { name: /\d+\. 선택/ }).click();
  }
  await create.click({ trial: true });
  for (const act of [
    () => next.click(),
    () => rules.press("Enter"),
    () => next.dblclick({ delay: 40 }),
  ]) {
    await button("뒤로 가기").click();
    await next.waitFor();
    await act();
    await page.waitForURL((u) => u.searchParams.get("step") === "3");
    await page.waitForTimeout(500); // 단계 전환과 비동기 폼 검증이 끝난 뒤 요청 수를 확인한다.
    assert.equal(posts, 0);
    assert.ok(await create.isEnabled());
  }
  await create.click();
  await page.getByRole("alertdialog").waitFor();
  assert.equal(posts, 1);
});
