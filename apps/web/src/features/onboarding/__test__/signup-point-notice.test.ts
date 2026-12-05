import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  dismissSignupPointNotice,
  hasSignupPointNotice,
  reserveSignupPointNotice,
} from "../signup-point-notice";

describe("가입 포인트 안내 예약", () => {
  const values = new Map<string, string>();
  beforeEach(() => {
    values.clear();
    vi.stubGlobal("localStorage", {
      setItem: (key: string, value: string) => values.set(key, value),
      getItem: (key: string) => values.get(key) ?? null,
      removeItem: (key: string) => values.delete(key),
    });
    vi.stubGlobal("window", { dispatchEvent: () => true });
  });

  it("성공한 계정에만 예약하고 확인 후 다시 표시하지 않는다", () => {
    expect(hasSignupPointNotice(1)).toBe(false);
    reserveSignupPointNotice(1);
    expect(hasSignupPointNotice(1)).toBe(true);
    expect(hasSignupPointNotice(2)).toBe(false);
    dismissSignupPointNotice(1);
    expect(hasSignupPointNotice(1)).toBe(false);
  });

  it("저장소가 차단되면 잘못된 안내를 표시하지 않는다", () => {
    vi.stubGlobal("localStorage", {
      setItem: () => {
        throw new Error("blocked");
      },
      getItem: () => {
        throw new Error("blocked");
      },
    });
    expect(() => reserveSignupPointNotice(1)).not.toThrow();
    expect(hasSignupPointNotice(1)).toBe(false);
  });
});
