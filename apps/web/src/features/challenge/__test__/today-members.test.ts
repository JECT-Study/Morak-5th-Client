import { describe, expect, it } from "vitest";

import { buildTodayMembers, formatMemberTime } from "../today-members";
import type { MyChallengeCardData } from "../types";

const card = (overrides: Partial<MyChallengeCardData> = {}): MyChallengeCardData => ({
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
  memberCount: 3,
  successRate: null,
  depositAmount: 0,
  todayCertifications: {
    certifiedCount: 1,
    targetCount: 3,
    photos: [{ memberId: 20, imageUrl: "/a.png", certifiedAt: "2026-12-14T06:12:00+09:00" }],
  },
  myTodayStatus: null,
  pendingJudgeCount: 0,
  ...overrides,
});

const participants = [
  { userId: 30, nickname: "혜진", profileImageUrl: null, role: "MEMBER" as const },
  { userId: 20, nickname: "양파깡", profileImageUrl: null, role: "MEMBER" as const },
  { userId: 10, nickname: "나의닉네임", profileImageUrl: null, role: "HOST" as const },
];

describe("formatMemberTime", () => {
  it("24시간 시:분으로 앞자리 0을 살려 보인다", () => {
    expect(formatMemberTime("2026-12-14T06:12:00+09:00")).toBe("06:12");
  });
});

describe("buildTodayMembers", () => {
  it("나 → 오늘 인증한 팀원 → 나머지 순이고, 사진과 시각·인증 전을 붙인다", () => {
    const members = buildTodayMembers(card(), participants, 10);
    expect(members.map((m) => [m.name, m.label, m.imageUrl])).toEqual([
      ["나", "인증 전", null],
      ["양파깡", "06:12", "/a.png"],
      ["혜진", "인증 전", null],
    ]);
  });

  it("내가 제출했지만 판정 전이라 사진이 없으면 인증완료로 보인다", () => {
    const members = buildTodayMembers(card({ myTodayStatus: "PENDING" }), participants, 10);
    expect(members[0]).toMatchObject({ name: "나", label: "인증완료" });
  });

  it("팀원 목록이 없으면 사진 칸과 남은 빈칸만 이름 없이 만든다", () => {
    const members = buildTodayMembers(card(), undefined, 10);
    expect(members.map((m) => [m.name, m.label])).toEqual([
      [null, "06:12"],
      [null, "인증 전"],
      [null, "인증 전"],
    ]);
  });

  it("이름 없이도 제출했지만 판정 전인 칸을 인증완료로 센다(제출 2 · 승인 1)", () => {
    const today = card().todayCertifications!;
    const members = buildTodayMembers(
      card({ todayCertifications: { ...today, certifiedCount: 2 } }),
      undefined,
      10,
    );
    expect(members.map((m) => m.label)).toEqual(["06:12", "인증완료", "인증 전"]);
  });

  it("승인 대기면 나는 승인대기, 다른 팀원은 잠금과 ???로 보인다", () => {
    const members = buildTodayMembers(
      card({ phase: "PENDING_APPROVAL", todayCertifications: null }),
      participants.filter((p) => p.userId !== 10),
      10,
    );
    expect(members.map((m) => [m.name, m.label, m.locked])).toEqual([
      ["나", "승인대기", true],
      ["혜진", "???", true],
      ["양파깡", "???", true],
    ]);
  });
});
