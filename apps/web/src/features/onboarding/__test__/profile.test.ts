import { describe, expect, it } from "vitest";

import { EMPTY_PROFILE, isProfileBlocked, type ProfileForm } from "../profile";
import { NICKNAME_TAKEN } from "../use-onboarding-mutations";

const valid: ProfileForm = { ...EMPTY_PROFILE, nickname: "고구마깡", interests: ["STUDY"] };

describe("온보딩 정보 입력 '다음'", () => {
  it("필수 칸을 채우면 누를 수 있다", () => {
    expect(isProfileBlocked(valid, {})).toBe(false);
  });

  it.each<[string, Partial<ProfileForm>]>([
    ["닉네임이 비어 있음", { nickname: "" }],
    ["닉네임이 짧음", { nickname: "고" }],
    ["닉네임에 특수문자", { nickname: "고구마!" }],
    ["관심 분야를 안 고름", { interests: [] }],
    ["링크가 잘못됨", { link: "주소 아님" }],
  ])("%s이면 막는다", (_, patch) => {
    expect(isProfileBlocked({ ...valid, ...patch }, {})).toBe(true);
  });

  it("이미 쓰는 닉네임이면 막고, 확인 요청 실패는 다시 누를 수 있다", () => {
    expect(isProfileBlocked(valid, { nickname: NICKNAME_TAKEN })).toBe(true);
    expect(isProfileBlocked(valid, { nickname: "닉네임을 확인하지 못했어요." })).toBe(false);
  });
});
