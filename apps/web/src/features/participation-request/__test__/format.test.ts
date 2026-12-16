import { describe, expect, it } from "vitest";

import { formatAppliedAt } from "../format";

// 2026-12-17 15:00 KST
const now = new Date("2026-12-17T06:00:00Z");

describe("신청 시각", () => {
  it("한 시간 안은 몇 분 전으로 보인다", () => {
    expect(formatAppliedAt("2026-12-17T05:59:40Z", now)).toBe("방금");
    expect(formatAppliedAt("2026-12-17T05:57:00Z", now)).toBe("3분 전");
  });

  it("오늘·어제·그 전을 나눠 12시간제로 보인다", () => {
    expect(formatAppliedAt("2026-12-17T00:30:00Z", now)).toBe("오늘 오전 9:30");
    expect(formatAppliedAt("2026-12-16T03:00:00Z", now)).toBe("어제 오후 12:00");
    expect(formatAppliedAt("2026-12-14T21:02:00Z", now)).toBe("12월 15일 오전 6:02");
  });
});
