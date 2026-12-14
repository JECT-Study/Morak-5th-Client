import { describe, expect, it } from "vitest";

import { todayCertificationMessage } from "../today-certification-banner";
import type { MyChallengeCardData } from "../types";

const card = (overrides: Partial<MyChallengeCardData>): MyChallengeCardData => ({
  id: 1,
  phase: "IN_PROGRESS",
  category: "생활습관",
  isPrivate: false,
  title: "매일 아침 6시 기상",
  description: "",
  currentDay: 5,
  totalDays: 14,
  startDate: "2026-12-10",
  endDate: "2026-12-23",
  memberCount: 8,
  successRate: 50,
  depositAmount: 0,
  todayCertifications: { targetCount: 8, photos: [] },
  myTodayStatus: null,
  pendingJudgeCount: 0,
  ...overrides,
});

describe("todayCertificationMessage", () => {
  it("남은 인증이 하나면 챌린지 이름을 붙인다", () => {
    expect(todayCertificationMessage([card({})])).toBe("매일 아침 6시 기상 인증 1개 남아있어요!");
  });

  it("여러 개면 개수만 보인다", () => {
    expect(todayCertificationMessage([card({ id: 1 }), card({ id: 2 })])).toBe(
      "인증 2개 남아있어요!",
    );
  });

  it("제출했거나 진행 중이 아니거나 인증 집계가 없으면 세지 않는다", () => {
    expect(
      todayCertificationMessage([
        card({ id: 1, myTodayStatus: "PENDING" }),
        card({ id: 2, phase: "BEFORE_START" }),
        card({ id: 3, todayCertifications: null }),
      ]),
    ).toBeNull();
  });
});
