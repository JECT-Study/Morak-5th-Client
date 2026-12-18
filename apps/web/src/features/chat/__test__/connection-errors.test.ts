import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/api/client";

import { isFatalTicketError, isRetryableStompError } from "../chat-connection";

const session = vi.hoisted(() => ({ gone: true }));
vi.mock("@/shared/api/refresh", () => ({
  REFRESH_URL: "/api/auth/refresh",
  refreshOnce: vi.fn(),
  isSessionGone: () => session.gone,
}));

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
  it("재발급이 서버에서 401로 거절된 401과 온보딩 전 403만 멈춘다", () => {
    session.gone = true;
    expect(isFatalTicketError(new ApiError(401, "AUTH_007", "만료"))).toBe(true);
    expect(isFatalTicketError(new ApiError(403, "USER_010", "온보딩 전"))).toBe(true);
  });

  it("재발급이 네트워크 오류로 실패한 401은 다시 연결한다", () => {
    session.gone = false;
    expect(isFatalTicketError(new ApiError(401, "UNAUTHENTICATED", "로그인 필요"))).toBe(false);
    expect(isFatalTicketError(new ApiError(403, "USER_010", "온보딩 전"))).toBe(true);
  });

  it("네트워크·서버 오류는 다음 재연결 때 다시 받는다", () => {
    expect(isFatalTicketError(new TypeError("Failed to fetch"))).toBe(false);
    expect(isFatalTicketError(new ApiError(502, "UNKNOWN", "서버 오류"))).toBe(false);
  });
});
