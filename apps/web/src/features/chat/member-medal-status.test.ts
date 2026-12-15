import { describe, expect, it } from "vitest";
import { medalStatus } from "./member-medal-status";

describe("팀원 메달 상태", () => {
  const earned = [{ code: "RUN_2", category: "RUN", level: 2, name: "달리기", iconUrl: null }];
  it("정확히 일치한 코드만 획득으로 표시한다", () => {
    expect(medalStatus({ code: "RUN_2", level: 2 }, "RUN", earned)).toBe("earned");
    expect(medalStatus({ code: "RUN_1", level: 1 }, "RUN", earned)).toBe("unknown");
    expect(medalStatus({ code: "RUN_3", level: 3 }, "RUN", earned)).toBe("locked");
    expect(medalStatus({ code: "READ_1", level: 1 }, "READ", earned)).toBe("locked");
  });
});
