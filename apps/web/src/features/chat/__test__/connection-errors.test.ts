import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/api/client";

import { isFatalTicketError, isRetryableStompError } from "../use-chat-room";

describe("isRetryableStompError", () => {
  it("code가 없거나 티켓 문제면 다시 연결한다", () => {
    expect(isRetryableStompError(undefined)).toBe(true);
    expect(isRetryableStompError("CHAT_008")).toBe(true);
    expect(isRetryableStompError("CHAT_009")).toBe(true);
  });

  it("다시 연결해도 소용없는 code면 멈춘다", () => {
    expect(isRetryableStompError("CHAT_001")).toBe(false);
  });
});

describe("isFatalTicketError", () => {
  it("재발급까지 실패한 401과 온보딩 전 403만 멈춘다", () => {
    expect(isFatalTicketError(new ApiError(401, "AUTH_007", "만료"))).toBe(true);
    expect(isFatalTicketError(new ApiError(403, "USER_010", "온보딩 전"))).toBe(true);
  });

  it("네트워크·서버 오류는 다음 재연결 때 다시 받는다", () => {
    expect(isFatalTicketError(new TypeError("Failed to fetch"))).toBe(false);
    expect(isFatalTicketError(new ApiError(502, "UNKNOWN", "서버 오류"))).toBe(false);
  });
});
