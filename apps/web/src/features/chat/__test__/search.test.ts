import { describe, expect, it } from "vitest";

import { shouldDelayChatSearch } from "../search";

describe("채팅 검색의 한글 조합", () => {
  it("조합 중 끝이 낱자모일 때만 요청을 미룬다", () => {
    expect(shouldDelayChatSearch("운ㄷ", true)).toBe(true);
    expect(shouldDelayChatSearch("운동", true)).toBe(false);
    expect(shouldDelayChatSearch("운ㄷ", false)).toBe(false);
    expect(shouldDelayChatSearch("운동", false)).toBe(false);
    expect(shouldDelayChatSearch("", false)).toBe(false);
  });
});
