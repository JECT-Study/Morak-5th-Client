import { describe, expect, it } from "vitest";

import { roleLabel } from "../format";

describe("채팅 역할 배지", () => {
  it("백엔드 역할에 맞는 배지만 표시한다", () => {
    expect(roleLabel("HOST")).toBe("방장");
    expect(roleLabel("DEPUTY")).toBe("부방장");
    expect(roleLabel("MEMBER")).toBeNull();
    expect(roleLabel(undefined)).toBeNull();
  });
});
