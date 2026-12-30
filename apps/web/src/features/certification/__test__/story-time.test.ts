import { describe, expect, it } from "vitest";

import { formatStoryTime } from "../story-time";

describe("formatStoryTime", () => {
  const now = new Date("2026-12-31T00:30:00+09:00");

  it("한국 날짜로 오늘 올린 인증에만 '오늘'을 붙인다", () => {
    expect(formatStoryTime("2026-12-30T15:02:00Z", now)).toBe("오늘 00:02");
    expect(formatStoryTime("2026-12-30T14:59:00Z", now)).toBe("23:59");
  });
});
