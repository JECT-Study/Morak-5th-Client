import { expect, it } from "vitest";

import { submittedGuide } from "../submitted-guide";

it("포인트 공개는 운영진이 판정하고 자동 승인을 말하지 않는다", () => {
  const guide = submittedGuide(true, "HOST");
  expect(guide).toContain("운영진이 내일 인증을 확인해요.");
  expect(guide).not.toContain("자동 승인");
});

it("그 외에는 제출자에 맞는 담당과 정오 자동 승인을 안내한다", () => {
  expect(submittedGuide(false, "MEMBER")).toMatch(/^방장이 내일 정오까지/);
  expect(submittedGuide(false, "DEPUTY")).toMatch(/^방장이 내일 정오까지/);
  expect(submittedGuide(false, "HOST")).toMatch(/^부방장이 내일 정오까지/);
  expect(submittedGuide(false, undefined)).toMatch(/^내일 정오까지/);
  expect(submittedGuide(false, "HOST")).toContain("정오까지 확인하지 않으면 자동 승인돼요.");
});
