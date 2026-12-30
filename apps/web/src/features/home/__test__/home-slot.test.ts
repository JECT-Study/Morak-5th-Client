import { describe, expect, it } from "vitest";

import { formatRemaining, remainingMinutes, toHomeSlotContent } from "../home-slot";
import type { HomeBanner } from "../types";

const banner = (overrides: Partial<HomeBanner>): HomeBanner => ({
  type: "BROWSE",
  challengeId: 7,
  challengeTitle: "퇴근 후 30분 운동",
  certificationId: null,
  notificationId: null,
  count: null,
  pointAmount: null,
  daysLeft: null,
  deadline: null,
  ...overrides,
});

const content = (overrides: Partial<HomeBanner>, noPoint = false) => {
  const slot = toHomeSlotContent(banner(overrides), { minutesLeft: 80, noPoint });
  return slot && [slot.title, slot.description, slot.href];
};

describe("toHomeSlotContent", () => {
  it.each<[Partial<HomeBanner>, string[]]>([
    [
      { type: "DEADLINE_SOON", count: 1 },
      ["인증 마감 1시간 20분 전", "퇴근 후 30분 운동", "/challenges/7/certifications/new"],
    ],
    [
      { type: "EXPELLED" },
      ["챌린지에서 퇴장됐어요", "이유와 포인트 확인하기", "/challenges/7/results"],
    ],
    [
      { type: "CERTIFICATION_REJECTED", certificationId: 31 },
      ["인증이 반려됐어요", "반려된 이유 확인하기", "/challenges/7/certifications/31"],
    ],
    [
      { type: "LAST_CHANCE" },
      ["오늘 놓치면 퇴장돼요", "퇴근 후 30분 운동", "/challenges/7/certifications/new"],
    ],
    [
      { type: "NOT_JOINED", pointAmount: 1500 },
      ["참여하지 못했어요", "1,500P를 돌려드렸어요", "/my/points"],
    ],
    [
      { type: "CHALLENGE_ENDED" },
      ["챌린지가 끝났어요", "결과와 환급 포인트 보기", "/challenges/7/results"],
    ],
    [
      { type: "PENDING_APPLICATIONS", count: 2 },
      ["참여 신청이 2건 있어요", "퇴근 후 30분 운동", "/challenges/7/manage/requests"],
    ],
    [
      { type: "TODO_TODAY", count: 1 },
      ["오늘 인증이 1개 남았어요", "퇴근 후 30분 운동", "/challenges/7/certifications/new"],
    ],
    [
      { type: "STARTS_SOON", daysLeft: 3 },
      ["3일 뒤에 시작해요", "퇴근 후 30분 운동", "/challenges/7"],
    ],
    [
      { type: "ALL_DONE" },
      ["오늘 인증을 다 마쳤어요", "내 인증 기록 보기", "/challenges/7/records"],
    ],
    [
      { type: "BROWSE", challengeId: null, challengeTitle: null },
      ["다른 챌린지도 둘러보세요", "지금 모집 중이에요", "/challenges"],
    ],
  ])("종류별 문구와 이동 %j", (input, expected) => {
    expect(content(input)).toEqual(expected);
  });

  it("시작이 하루 남았으면 내일, 당일이면 오늘로 쓴다", () => {
    expect(content({ type: "STARTS_SOON", daysLeft: 1 })?.[0]).toBe("내일 시작해요");
    expect(content({ type: "STARTS_SOON", daysLeft: 0 })?.[0]).toBe("오늘 시작해요");
  });

  it("포인트 없는 챌린지는 포인트 문구를 빼고, 참여 실패는 알림함으로 보낸다", () => {
    expect(content({ type: "CHALLENGE_ENDED" }, true)?.[1]).toBe("결과 보기");
    expect(content({ type: "EXPELLED" }, true)?.[1]).toBe("이유 확인하기");
    expect(content({ type: "NOT_JOINED" })).toEqual([
      "참여하지 못했어요",
      "퇴근 후 30분 운동",
      "/notifications",
    ]);
  });

  it("모르는 종류이거나 이동에 필요한 값이 없으면 숨긴다", () => {
    expect(content({ type: "SOMETHING_NEW" })).toBeNull();
    expect(content({ type: "TODO_TODAY", count: 1, challengeId: null })).toBeNull();
    expect(content({ type: "CERTIFICATION_REJECTED" })).toBeNull();
  });
});

describe("남은 시간", () => {
  const deadline = "2026-12-30T23:59:59+09:00";
  const at = (time: string) => remainingMinutes(deadline, Date.parse(`2026-12-30T${time}+09:00`));

  it("시간과 분으로 쓰고, 정각이면 시간만, 1시간 미만이면 분만 쓴다", () => {
    expect(formatRemaining(at("22:40:00"))).toBe("1시간 20분");
    expect(formatRemaining(at("22:00:00"))).toBe("2시간");
    expect(formatRemaining(at("23:40:00"))).toBe("20분");
  });

  it("1분 미만이면 1분이고, 자정이 되면 지난 것으로 본다", () => {
    expect(formatRemaining(at("23:59:30"))).toBe("1분");
    expect(at("23:59:59")).toBe(1);
    expect(remainingMinutes(deadline, Date.parse("2026-12-31T00:00:00+09:00"))).toBe(0);
  });
});
