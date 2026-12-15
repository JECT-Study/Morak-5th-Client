import { describe, expect, it } from "vitest";

import { inviteCodeFooterState, readInviteCodeInput } from "../invite-code";

describe("초대 코드 입력 읽기", () => {
  it("소문자는 대문자로 바꾸고 영문·숫자만 남긴다", () => {
    expect(readInviteCodeInput("ab12cd")).toBe("AB12CD");
    expect(readInviteCodeInput("a b-1한2")).toBe("AB12");
  });

  it("서버 형식인 6자리까지만 받는다", () => {
    expect(readInviteCodeInput("123456789")).toBe("123456");
    // 다 찬 뒤 한 글자 더 쳐도 앞 6자리를 유지한다
    expect(readInviteCodeInput("ABC12XY")).toBe("ABC12X");
  });

  it("붙여넣은 값은 기호·공백을 먼저 거른 뒤 자른다", () => {
    expect(readInviteCodeInput("AB-12-CD")).toBe("AB12CD");
    expect(readInviteCodeInput(" ab12cd")).toBe("AB12CD");
    expect(readInviteCodeInput("AB 12 CD\n")).toBe("AB12CD");
  });

  it("문장째 붙여넣으면 그 안의 6자리 코드를 쓴다", () => {
    expect(readInviteCodeInput("초대코드: AB12CD")).toBe("AB12CD");
    expect(readInviteCodeInput("Morak 초대 코드 ab12cd 입니다")).toBe("AB12CD");
  });
});

describe("초대 코드 모달 푸터 상태", () => {
  it("6자리 전에는 버튼이 비활성이고 문구가 없다", () => {
    expect(inviteCodeFooterState({ complete: false, busy: false, errorMessage: null })).toEqual({
      message: null,
      tone: "info",
      disabled: true,
      ariaDisabled: false,
    });
  });

  it("조회 중에는 시안처럼 검정 버튼(disabled 아님)과 확인 중 문구를 함께 보인다", () => {
    const state = inviteCodeFooterState({ complete: true, busy: true, errorMessage: null });
    expect(state.disabled).toBe(false);
    expect(state.ariaDisabled).toBe(true);
    expect(state.message).toBe("코드를 확인하고 있어요!");
    expect(state.tone).toBe("info");
  });

  it("오류는 같은 자리에 오류 문구로 보인다", () => {
    const state = inviteCodeFooterState({
      complete: true,
      busy: false,
      errorMessage: "유효하지 않은 코드입니다",
    });
    expect(state).toMatchObject({ message: "유효하지 않은 코드입니다", tone: "error" });
    expect(state.disabled).toBe(false);
  });
});
