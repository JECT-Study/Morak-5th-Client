import { describe, expect, it } from "vitest";

import { formatStartDDay } from "./utils";

describe("시작일 D-day", () => {
  it("한국 날짜가 바뀌는 자정과 연도 경계를 따른다", () => {
    expect(formatStartDDay("2027-01-01", new Date("2026-12-31T14:59:59Z"))).toBe("D-1");
    expect(formatStartDDay("2027-01-01", new Date("2026-12-31T15:00:00Z"))).toBe("D-Day");
    expect(formatStartDDay("2027-01-01", new Date("2027-01-01T15:00:00Z"))).toBe("D+1");
  });

  it("윤일을 달력 날짜로 계산한다", () => {
    expect(formatStartDDay("2028-03-01", new Date("2028-02-28T03:00:00Z"))).toBe("D-2");
  });
});
