import { describe, expect, it } from "vitest";

import { extractInviteCode, inviteCodeFooterState, readInviteCodeInput } from "../invite-code";
import { buildShareContent } from "../share-link";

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
});

describe("붙여넣은 글에서 초대 코드 찾기", () => {
  it("기호·공백을 먼저 거른 뒤 자른다", () => {
    expect(extractInviteCode("AB-12-CD")).toBe("AB12CD");
    expect(extractInviteCode(" ab12cd")).toBe("AB12CD");
    expect(extractInviteCode("AB 12 CD\n")).toBe("AB12CD");
  });

  it("앞에 나온 6글자 영단어가 아니라 '코드' 뒤의 코드를 쓴다", () => {
    expect(extractInviteCode("'Coding 30일' 초대 코드: AB12CD")).toBe("AB12CD");
    expect(extractInviteCode("초대코드: ab12cd")).toBe("AB12CD");
  });

  it("초대 링크만 붙여넣으면 경로의 코드를 쓴다", () => {
    expect(extractInviteCode("https://morak.app/invite/AB12CD")).toBe("AB12CD");
    expect(
      extractInviteCode(
        "https://morak.onelink.me/AbCd?deep_link_value=invite&deep_link_sub1=AB12CD",
      ),
    ).toBe("AB12CD");
  });

  it("6자리 덩어리가 딱 하나면 그것을 쓴다", () => {
    expect(extractInviteCode("이 코드로 들어와 ab12cd 기다릴게")).toBe("AB12CD");
    // 덩어리가 맨 앞에 있어도, 한 글자 간격으로 붙어 있어도 경계를 똑같이 센다
    expect(extractInviteCode("ab12cd 기다릴게")).toBe("AB12CD");
    // 두 덩어리를 모두 세면 하나로 정하지 못해 앞 6글자로 자른다(뒤 덩어리를 놓치면 EF34GH가 된다)
    expect(extractInviteCode("zz EF34GH,AB12CD")).toBe("ZZEF34");
  });

  describe("우리 앱 공유 문구(공유 창 실패 시 클립보드에 '문구\n링크'로 들어간다)", () => {
    const challenge = { id: 7, title: "Coding 30일", visibility: "PRIVATE" };
    const toClipboard = (content: ReturnType<typeof buildShareContent>) =>
      `${content?.title}\n${content?.url}`;

    it("웹 초대 링크", () => {
      const content = buildShareContent(challenge, "AB12CD", { origin: "https://morak.app" });
      expect(extractInviteCode(toClipboard(content))).toBe("AB12CD");
      expect(extractInviteCode(content?.title ?? "")).toBe("AB12CD");
    });

    it("OneLink 초대 링크", () => {
      const content = buildShareContent({ ...challenge, title: "매일 Health 체크" }, "XY34ZW", {
        origin: "https://morak.app",
        oneLinkUrl: "https://morak.onelink.me/AbCd",
      });
      expect(extractInviteCode(toClipboard(content))).toBe("XY34ZW");
      expect(extractInviteCode(content?.url ?? "")).toBe("XY34ZW");
    });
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
