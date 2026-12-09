import { describe, expect, it } from "vitest";

import { ApiError } from "../../../shared/api/client";

import {
  toAdButtonAriaLabel,
  toAdButtonLabel,
  toAdLimitDescription,
  toAdRemainingLine,
  toRewardErrorMessage,
  toRewardMessage,
} from "../messages";

describe("광고 결과 문구", () => {
  it("포인트가 들어왔으면 받은 포인트를 알려준다", () => {
    expect(toRewardMessage({ status: "rewarded", credited: true, gained: 500 })).toBe(
      "500P를 받았어요.",
    );
  });

  it("보상은 인정됐지만 잔액에 아직 안 보이면 잠시 후 반영된다고 알려준다", () => {
    expect(toRewardMessage({ status: "rewarded", credited: false, gained: 0 })).toBe(
      "광고 시청을 확인했어요. 잠시 후 포인트가 반영돼요.",
    );
  });

  it("끝까지 보지 않았거나 실패한 경우를 구분한다", () => {
    expect(toRewardMessage({ status: "closed" })).toContain("끝까지");
    expect(toRewardMessage({ status: "failed" })).toContain("불러오지 못했어요");
    expect(toRewardMessage({ status: "unavailable" })).toContain("볼 수 없어요");
  });

  it("시작 API가 거절하면 서버 메시지를 그대로, 서버 오류면 일반 문구를 쓴다", () => {
    const limit = new ApiError(
      409,
      "AD_DAILY_LIMIT_EXCEEDED",
      "오늘은 광고 보상을 모두 받았습니다.",
    );
    expect(toRewardErrorMessage(limit)).toBe("오늘은 광고 보상을 모두 받았습니다.");
    expect(toRewardErrorMessage(new ApiError(502, "BACKEND_UNAVAILABLE", "연결 불가"))).toBe(
      "광고를 시작하지 못했어요. 잠시 후 다시 시도해 주세요.",
    );
    expect(toRewardErrorMessage(new Error("boom"))).toBe(
      "광고를 시작하지 못했어요. 잠시 후 다시 시도해 주세요.",
    );
  });
});

describe("광고 남은 횟수 문구", () => {
  it("버튼에는 오늘 받은 횟수를, 모달에는 남은 횟수를 보여 준다", () => {
    const remaining = { remainingToday: 3, dailyLimit: 5 };
    expect(toAdButtonLabel(remaining)).toBe("광고 보고 500P 받기 · 오늘 2/5회");
    expect(toAdRemainingLine(remaining)).toBe("오늘 남은 횟수 3/5회");
  });

  it("모두 받았으면 5/5회, 남은 횟수 0/5회", () => {
    const remaining = { remainingToday: 0, dailyLimit: 5 };
    expect(toAdButtonLabel(remaining)).toBe("광고 보고 500P 받기 · 오늘 5/5회");
    expect(toAdRemainingLine(remaining)).toBe("오늘 남은 횟수 0/5회");
  });

  it("횟수를 모르면 기본 문구만 쓴다", () => {
    expect(toAdButtonLabel(undefined)).toBe("광고 보고 500P 받기");
    expect(toAdRemainingLine(undefined)).toBeNull();
    expect(toAdButtonAriaLabel(undefined)).toBeNull();
  });

  it("스크린리더에는 받은 횟수를 풀어서 읽어 준다", () => {
    expect(toAdButtonAriaLabel({ remainingToday: 3, dailyLimit: 5 })).toBe(
      "광고 보고 500P 받기, 오늘 5회 중 2회 받음",
    );
  });

  it("소진 모달은 서버의 하루 횟수를 쓰고, 모르면 5회로 둔다", () => {
    expect(toAdLimitDescription({ remainingToday: 0, dailyLimit: 3 })).toBe(
      "자정에 다시 3회로 초기화되며,\n출석으로도 받을 수 있어요.",
    );
    expect(toAdLimitDescription(undefined)).toContain("5회로");
  });
});
