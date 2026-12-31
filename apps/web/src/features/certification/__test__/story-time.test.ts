import { describe, expect, it } from "vitest";

import { formatRecentSubmission, formatStoryTime } from "../story-time";

describe("인증 피드의 최근 제출 시각", () => {
  const now = new Date("2026-12-31T09:00:00+09:00");

  it("1분 미만이면 방금, 한 시간 미만이면 지난 분을 보인다", () => {
    expect(formatRecentSubmission("2026-12-30T23:59:01Z", now)).toBe("방금");
    expect(formatRecentSubmission("2026-12-30T23:59:00Z", now)).toBe("1분전");
    expect(formatRecentSubmission("2026-12-31T08:30:00+09:00", now)).toBe("30분전");
  });

  it("한 시간이 지났거나 기기 시각보다 늦은 제출은 상대 시각을 쓰지 않는다", () => {
    expect(formatRecentSubmission("2026-12-30T23:00:00Z", now)).toBe("");
    expect(formatRecentSubmission("2026-12-31T00:00:01Z", now)).toBe("");
  });
});

describe("formatStoryTime", () => {
  const now = new Date("2026-12-31T00:30:00+09:00");

  it("한국 날짜로 오늘 올린 인증에만 '오늘'을 붙인다", () => {
    expect(formatStoryTime("2026-12-30T15:02:00Z", now)).toBe("오늘 00:02");
    expect(formatStoryTime("2026-12-30T14:59:00Z", now)).toBe("23:59");
  });
});
