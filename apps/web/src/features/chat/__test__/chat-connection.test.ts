// features/chat/__test__/chat-connection.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/api/client";

import { fetchChatTicket } from "../chat-api";
import {
  type ChatConnectionState,
  RECONNECT_STALL_TIMEOUT,
  openChatConnection,
} from "../chat-connection";
import { CONNECT_TIMEOUT } from "../chat-socket";
import { FakeWebSocket } from "./fake-websocket";

const session = vi.hoisted(() => ({ gone: false }));
vi.mock("@/shared/api/refresh", () => ({
  REFRESH_URL: "/api/auth/refresh",
  refreshOnce: vi.fn(),
  isSessionGone: () => session.gone,
}));
vi.mock("../chat-api", () => ({ fetchChatTicket: vi.fn() }));

const CONNECTED = "CONNECTED\nversion:1.2\nheart-beat:10000,10000\n\n\0";
const ticketMock = vi.mocked(fetchChatTicket);
/** 재발급이 네트워크 오류로 실패했을 때 request가 던지는 에러(원래 요청의 401) */
const unauthorized = () => new ApiError(401, "UNAUTHENTICATED", "로그인이 필요합니다.");

let win: EventTarget;
let doc: EventTarget & { visibilityState: string };
let connection: EventTarget & { type?: string };

beforeEach(() => {
  vi.useFakeTimers();
  FakeWebSocket.instances = [];
  session.gone = false;
  ticketMock.mockReset();
  ticketMock.mockResolvedValue({ ticket: "abc" } as Awaited<ReturnType<typeof fetchChatTicket>>);
  win = new EventTarget();
  doc = Object.assign(new EventTarget(), { visibilityState: "visible" });
  connection = Object.assign(new EventTarget(), { type: "wifi" });
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", doc);
  vi.stubGlobal("navigator", { connection });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const open = async () => {
  const states: ChatConnectionState[] = [];
  const onDisconnect = vi.fn();
  const conn = openChatConnection({
    brokerURL: "ws://test",
    webSocketFactory: () => new FakeWebSocket() as unknown as WebSocket,
    onState: (s) => states.push(s),
    onConnect: vi.fn(),
    onDisconnect,
  });
  await vi.advanceTimersByTimeAsync(0);
  const last = () => states.at(-1);
  return { conn, states, last, onDisconnect };
};

const latest = () => FakeWebSocket.instances.at(-1)!;
const connectLatest = () => {
  latest().open();
  latest().receive(CONNECTED);
};
const ticketOf = (socket: FakeWebSocket) => socket.sent.find((f) => f.startsWith("CONNECT"));
const visible = () => doc.dispatchEvent(new Event("visibilitychange"));

describe("openChatConnection 멈춘 연결 다시 시작", () => {
  it("재발급이 네트워크 오류로 실패한 401은 멈추지 않고, 네트워크가 돌아오면 바로 다시 연결한다", async () => {
    ticketMock.mockRejectedValueOnce(unauthorized());
    const { conn, last } = await open();

    expect(last()?.status).not.toBe("error");
    expect(conn.client.active).toBe(true);
    latest().open(); // 티켓 없이 시도 → 서버가 CHAT_008로 거절하고 닫는다
    latest().receive("ERROR\ncode:CHAT_008\nmessage:만료된 티켓\n\n\0");
    latest().drop();

    win.dispatchEvent(new Event("online"));
    await vi.advanceTimersByTimeAsync(0);
    expect(ticketOf(latest())).toBeUndefined(); // 아직 open 전
    latest().open();
    expect(ticketOf(latest())).toContain("ticket:abc");
    latest().receive(CONNECTED);
    expect(last()).toEqual({ status: "connected", error: null, stalled: false });

    conn.close();
  });

  it("로그인이 끝나(재발급 401) 멈췄으면 네트워크 변경에도 다시 시작하지 않고, 세션이 돌아온 뒤 화면 복귀에서 다시 시작한다", async () => {
    session.gone = true;
    ticketMock.mockRejectedValueOnce(unauthorized());
    const { conn, last } = await open();
    expect(last()?.status).toBe("error");
    expect(conn.client.active).toBe(false);

    win.dispatchEvent(new Event("online"));
    connection.type = "cellular";
    connection.dispatchEvent(new Event("change"));
    visible();
    await vi.advanceTimersByTimeAsync(0);
    expect(FakeWebSocket.instances).toHaveLength(0);
    expect(last()?.status).toBe("error");

    // 다른 탭에서 다시 로그인해 세션이 돌아왔다(refresh.ts는 화면 복귀 때 sessionGone을 푼다)
    session.gone = false;
    visible();
    expect(last()).toEqual({ status: "connecting", error: null, stalled: false });
    await vi.advanceTimersByTimeAsync(0);
    connectLatest();
    expect(last()?.status).toBe("connected");

    conn.close();
  });

  it("이미 멈춘 client도 화면 복귀·네트워크 변경에서 다시 시작하고 에러 표시를 지운다", async () => {
    session.gone = true;
    ticketMock.mockRejectedValueOnce(unauthorized());
    const { conn, last } = await open();
    expect(last()?.status).toBe("error");
    session.gone = false;

    connection.type = "cellular";
    connection.dispatchEvent(new Event("change"));
    expect(last()).toEqual({ status: "connecting", error: null, stalled: false });
    await vi.advanceTimersByTimeAsync(0);
    expect(conn.client.active).toBe(true);
    connectLatest();
    expect(last()?.status).toBe("connected");

    conn.close();
  });

  it("다시 연결해도 소용없는 에러(참가자 아님)로 멈췄으면 자동으로 다시 시작하지 않고, 다시 연결 버튼으로만 시작한다", async () => {
    const { conn, last } = await open();
    latest().open();
    latest().receive("ERROR\ncode:CHAT_001\nmessage:참가자가 아닙니다\n\n\0");
    await vi.advanceTimersByTimeAsync(0);
    expect(last()?.status).toBe("error");
    const count = FakeWebSocket.instances.length;

    win.dispatchEvent(new Event("online"));
    visible();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(FakeWebSocket.instances).toHaveLength(count);

    conn.reconnect();
    expect(last()?.status).toBe("connecting");
    await vi.advanceTimersByTimeAsync(0);
    expect(FakeWebSocket.instances).toHaveLength(count + 1);

    conn.close();
  });

  it("온보딩 전(403)으로 멈췄으면 자동으로 다시 시작하지 않는다", async () => {
    ticketMock.mockRejectedValueOnce(new ApiError(403, "USER_010", "온보딩 전"));
    const { conn, last } = await open();
    expect(last()?.status).toBe("error");

    win.dispatchEvent(new Event("online"));
    visible();
    await vi.advanceTimersByTimeAsync(0);
    expect(FakeWebSocket.instances).toHaveLength(0);

    conn.close();
  });
});

describe("openChatConnection 소켓을 버릴 때 화면 상태", () => {
  it("하트비트가 끊겨 소켓을 버리면 connected로 남지 않는다", async () => {
    const { conn, last, onDisconnect } = await open();
    connectLatest();
    latest().close = () => undefined; // 닫힘 이벤트가 오지 않는 소켓

    await vi.advanceTimersByTimeAsync(30_000);
    expect(onDisconnect).toHaveBeenCalled();
    expect(last()?.status).toBe("disconnected");

    conn.close();
  });

  it("네트워크 종류가 바뀌어 연결된 소켓을 버리면 바로 disconnected가 된다", async () => {
    const { conn, last, onDisconnect } = await open();
    connectLatest();
    latest().close = () => undefined;

    connection.type = "cellular";
    connection.dispatchEvent(new Event("change"));
    await vi.advanceTimersByTimeAsync(0);
    expect(onDisconnect).toHaveBeenCalledOnce(); // 보내는 중 메시지 실패 처리
    expect(last()?.status).toBe("disconnected");
    connectLatest();
    expect(last()?.status).toBe("connected");

    conn.close();
  });

  it("재연결 소켓이 연결 시간 안에 응답하지 않아도 disconnected로 남고 다시 시도한다", async () => {
    const { conn, last } = await open();
    connectLatest();
    latest().drop();
    expect(last()?.status).toBe("disconnected");

    await vi.advanceTimersByTimeAsync(5000);
    const hung = latest();
    hung.close = () => undefined;
    await vi.advanceTimersByTimeAsync(CONNECT_TIMEOUT);
    expect(last()?.status).toBe("disconnected");
    await vi.advanceTimersByTimeAsync(10_000);
    expect(latest()).not.toBe(hung);

    conn.close();
  });

  it("30초 넘게 다시 연결하지 못하면 stalled로 다시 연결 버튼을 보이고, 연결되면 지운다", async () => {
    const { conn, last } = await open();
    connectLatest();
    latest().drop();

    // 재연결이 계속 실패한다
    for (const wait of [5000, 10_000]) {
      await vi.advanceTimersByTimeAsync(wait);
      latest().drop();
    }
    expect(last()?.stalled).toBe(false);
    await vi.advanceTimersByTimeAsync(RECONNECT_STALL_TIMEOUT - 15_000);
    expect(last()).toEqual({ status: "disconnected", error: null, stalled: true });

    conn.reconnect();
    expect(last()).toEqual({ status: "connecting", error: null, stalled: false });
    await vi.advanceTimersByTimeAsync(0);
    connectLatest();
    expect(last()).toEqual({ status: "connected", error: null, stalled: false });

    conn.close();
  });
});
