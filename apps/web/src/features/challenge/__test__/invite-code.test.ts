import { describe, expect, it } from "vitest";

import { sanitizeInviteCodeInput } from "../invite-code";

describe("초대 코드 입력 정리", () => {
  it("소문자는 대문자로 바꾸고 영문·숫자만 남긴다", () => {
    expect(sanitizeInviteCodeInput("ab12cd")).toBe("AB12CD");
    expect(sanitizeInviteCodeInput("a b-1한2")).toBe("AB12");
  });

  it("서버 형식인 6자리까지만 받는다", () => {
    expect(sanitizeInviteCodeInput("123456789")).toBe("123456");
  });
});
