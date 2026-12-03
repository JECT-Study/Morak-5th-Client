import { describe, expect, it } from "vitest";

import { chatReadOnlyReason } from "../read-only";

describe("채팅 전송 제한", () => {
  it("완료와 퇴장 예정은 읽기 전용으로 구분한다", () => {
    expect(chatReadOnlyReason("ACTIVE", "2026-12-03", "2026-12-03")).toBeUndefined();
    expect(chatReadOnlyReason("ACTIVE", "2026-12-03", "2026-12-04")).toBe("ended");
    expect(chatReadOnlyReason("COMPLETED", "2026-12-03", "2026-12-03")).toBe("ended");
    expect(chatReadOnlyReason("EXPEL_NOTICED", "2026-12-03", "2026-12-02")).toBe("notice");
    expect(chatReadOnlyReason("EXPELLED", "2026-12-03", "2026-12-04")).toBe("left");
    expect(chatReadOnlyReason("EARLY_ENDED", "2026-12-03", "2026-12-02")).toBe("ended");
  });
});
