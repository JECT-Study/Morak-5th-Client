// features/chat/__test__/chat-diagnostics.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/api/client";

import { fetchChatTicket } from "../chat-api";
import { openChatConnection } from "../chat-connection";
import {
  type ChatDiagnostics,
  applySocketEvent,
  describeTicketError,
  formatDiagnostics,
  initialDiagnostics,
} from "../chat-diagnostics";
import { CONNECT_TIMEOUT, TICKET_TIMEOUT } from "../chat-socket";
import { FakeWebSocket } from "./fake-websocket";

vi.mock("@/shared/api/refresh", () => ({
  REFRESH_URL: "/api/auth/refresh",
  refreshOnce: vi.fn(),
  isSessionGone: () => false,
}));
vi.mock("../chat-api", () => ({ fetchChatTicket: vi.fn() }));

const ticketMock = vi.mocked(fetchChatTicket);
type Ticket = Awaited<ReturnType<typeof fetchChatTicket>>;

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  FakeWebSocket.instances = [];
  ticketMock.mockReset();
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", Object.assign(new EventTarget(), { visibilityState: "visible" }));
  vi.stubGlobal("navigator", {
    onLine: true,
    connection: Object.assign(new EventTarget(), { type: "cellular" }),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("chat-diagnostics", () => {
  it("단계·시도 횟수·최근 실패 3개와 네트워크 상태를 한 줄로 만든다", () => {
    let d: ChatDiagnostics = initialDiagnostics;
    d = applySocketEvent(d, { type: "ticket" });
    d = applySocketEvent(d, {
      type: "ticket-failed",
      reason: describeTicketError(new ApiError(502, "BACKEND_UNAVAILABLE", "x")),
    });
    d = applySocketEvent(d, { type: "socket" });
    d = applySocketEvent(d, { type: "close", code: 1006, reason: "", wasClean: false });
    d = applySocketEvent(d, { type: "ticket" });
    d = applySocketEvent(d, { type: "stomp-error", code: "CHAT_008", message: "만료된 티켓" });
    d = applySocketEvent(d, { type: "heartbeat-lost" });

    const line = formatDiagnostics(d, "wss://example.com:443/ws");
    expect(line).toContain("단계 티켓 요청");
    expect(line).toContain("시도 2");
    expect(line).toContain(
      "원인 하트비트 끊김 ← STOMP CHAT_008 만료된 티켓 ← 소켓 닫힘 1006 clean=false",
    );
    expect(line).not.toContain("BACKEND_UNAVAILABLE"); // 최근 3개만
    expect(line).toContain("online=true");
    expect(line).toContain("망=cellular");
    expect(line).toContain("ws=example.com");
  });

  it("티켓 요청 실패는 상태 코드·에러 코드 또는 에러 이름만 남긴다", () => {
    expect(describeTicketError(new ApiError(401, "UNAUTHENTICATED", "로그인이 필요합니다."))).toBe(
      "401 UNAUTHENTICATED",
    );
    expect(describeTicketError(new TypeError("Load failed"))).toBe("TypeError Load failed");
  });

  it("연결 과정의 사건(티켓 시간 초과·소켓 열림·연결 시간 초과·닫힘)을 모으고 티켓 값은 남기지 않는다", async () => {
    // 첫 티켓 요청은 멈추고, 다음 것은 받는다
    ticketMock.mockReturnValueOnce(new Promise<Ticket>(() => undefined));
    ticketMock.mockResolvedValue({ ticket: "secret-ticket" } as Ticket);
    const seen: ChatDiagnostics[] = [];
    const conn = openChatConnection({
      brokerURL: "ws://test",
      webSocketFactory: () => new FakeWebSocket() as unknown as WebSocket,
      onState: () => undefined,
      onConnect: () => undefined,
      onDisconnect: () => undefined,
      onDiagnostics: (d) => seen.push(d),
    });
    const last = () => seen.at(-1)!;

    await vi.advanceTimersByTimeAsync(0);
    expect(last().phase).toBe("ticket");
    await vi.advanceTimersByTimeAsync(TICKET_TIMEOUT);
    expect(last().failures[0]).toBe("티켓 시간 초과");
    expect(last().phase).toBe("socket");

    const socket = FakeWebSocket.instances[0];
    socket.open();
    expect(last().phase).toBe("connect");
    socket.close = () => undefined; // CONNECTED가 오지 않는다
    await vi.advanceTimersByTimeAsync(CONNECT_TIMEOUT);
    expect(last().failures.slice(0, 2)).toEqual([
      expect.stringMatching(/^소켓 닫힘 4001 /),
      "연결 시간 초과(CONNECT 대기)",
    ]);

    // 다음 시도는 연결된다
    await vi.advanceTimersByTimeAsync(5000);
    FakeWebSocket.instances[1].open();
    FakeWebSocket.instances[1].receive("CONNECTED\nversion:1.2\nheart-beat:10000,10000\n\n\0");
    expect(last()).toMatchObject({ phase: "connected", attempts: 2 });

    const logged = vi.mocked(console.info).mock.calls.flat().join("\n");
    expect(logged).toContain("[chat-diagnostics]");
    for (const text of [JSON.stringify(seen), logged, formatDiagnostics(last(), "ws://test")]) {
      expect(text).not.toContain("secret-ticket");
    }
    conn.close();
  });
});
