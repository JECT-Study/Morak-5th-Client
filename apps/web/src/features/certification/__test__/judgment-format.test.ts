import { describe, expect, it } from "vitest";

import { certificationDay, formatSubmitted } from "../components/judgment-screen";

describe("인증 관리 표시", () => {
  it("시작일을 1일차로 센다", () => {
    expect(certificationDay("2026-12-15", "2026-12-15")).toBe(1);
    expect(certificationDay("2026-12-15", "2026-12-17")).toBe(3);
  });

  it("제출 시각을 한국 시간 12시간제로 보인다", () => {
    expect(formatSubmitted("2026-12-12T11:10:00Z")).toBe("12월 12일 오후 8:10");
    expect(formatSubmitted("2026-12-04T23:05:00Z")).toBe("12월 5일 오전 8:05");
  });
});
