import { describe, expect, it } from "vitest";
import { earnedMedalCount, medalStatus } from "./member-medal-status";

describe("팀원 메달 상태", () => {
  const earned = [
    {
      code: "CERTIFICATION_2",
      category: "CERTIFICATION",
      level: 2,
      name: "꾸준함의 불꽃",
      iconUrl: null,
    },
  ];
  it("최고 단계 이하를 획득으로 표시한다", () => {
    expect(medalStatus({ level: 1 }, "CERTIFICATION", earned)).toBe("earned");
    expect(medalStatus({ level: 2 }, "CERTIFICATION", earned)).toBe("earned");
    expect(medalStatus({ level: 3 }, "CERTIFICATION", earned)).toBe("locked");
    expect(medalStatus({ level: 1 }, "COMPLETION", earned)).toBe("locked");
  });
  it("종류별 최고 단계의 합을 획득 수로 표시한다", () => {
    expect(
      earnedMedalCount([
        ...earned,
        { code: "HOST_3", category: "HOST", level: 3, name: "리더", iconUrl: null },
      ]),
    ).toBe(5);
    expect(earnedMedalCount([])).toBe(0);
  });
});
