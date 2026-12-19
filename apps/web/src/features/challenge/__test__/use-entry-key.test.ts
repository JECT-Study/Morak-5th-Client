import { describe, expect, it } from "vitest";

import { isNewEntry } from "../components/challenge-new/use-entry-key";

describe("만들기 화면 재진입 판정", () => {
  it("단계 기록(?step=)이 없으면 링크로 새로 들어온 것이라 폼을 새로 그린다", () => {
    expect(isNewEntry("")).toBe(true);
    expect(isNewEntry("?from=home")).toBe(true);
  });

  it("단계 기록이 있으면 만들기 중이라 입력을 그대로 둔다", () => {
    expect(isNewEntry("?step=1")).toBe(false);
    expect(isNewEntry("?step=3")).toBe(false);
  });
});
