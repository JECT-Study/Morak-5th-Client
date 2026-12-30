import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { todayKst } from "@/shared/lib/date";

import { ApprovalNotice } from "../components/challenge-card/approval-status";
import { toPendingChallengeCard } from "../my-challenges";
import type { MyParticipationItem } from "../types";
import { formatApprovalStart } from "../utils";

const item = {
  challengeId: 7,
  category: "EXERCISE",
  visibility: "PUBLIC",
  startDate: "2027-01-02",
  endDate: "2027-01-15",
  pointAmount: 1500,
  challengeStatus: "RECRUITING",
  replyDeadline: "2027-01-01",
} as MyParticipationItem;

const render = (overrides: Partial<MyParticipationItem> = {}) => {
  const card = toPendingChallengeCard({ ...item, ...overrides });
  return renderToStaticMarkup(
    <ApprovalNotice approval={card.approval!} pointAmount={card.depositAmount} />,
  );
};

describe("승인 대기 안내", () => {
  it("답변 기한과 보관 포인트, 같은 카테고리 모집 화면 링크를 보인다", () => {
    const html = render();
    expect(html).toContain("1월 1일까지 알려드려요");
    expect(html).toContain("1,500P 보관 중");
    expect(html).toContain('href="/challenges?category=EXERCISE"');
  });

  it("답변 기한이 없거나 0P면 그 줄을 숨긴다", () => {
    expect(render({ replyDeadline: null })).not.toContain("방장 답이 없으면");
    expect(render({ pointAmount: 0 })).not.toContain("보관 중");
  });
});

describe("formatApprovalStart", () => {
  const at = (iso: string) => formatApprovalStart("2027-01-02", false, todayKst(new Date(iso)));

  it("KST 자정에 하루가 줄고 당일은 D-DAY다", () => {
    expect(at("2026-12-31T14:59:59Z")).toBe("시작 D-2");
    expect(at("2026-12-31T15:00:00Z")).toBe("시작 D-1");
    expect(at("2027-01-01T15:00:00Z")).toBe("시작 D-DAY");
  });

  it("시작 보류면 날짜 대신 시작 보류다", () => {
    expect(toPendingChallengeCard({ ...item, challengeStatus: "START_HELD" }).approval).toEqual({
      replyDeadline: "2027-01-01",
      startHeld: true,
      category: "EXERCISE",
    });
    expect(formatApprovalStart("2027-01-02", true, "2027-01-03")).toBe("시작 보류");
  });
});
