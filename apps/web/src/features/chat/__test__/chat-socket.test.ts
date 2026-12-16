// features/chat/__tests__/chat-socket.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChatSocket, reconnectNow, watchResume } from "../chat-socket";
import { FakeWebSocket } from "./fake-websocket";

const CONNECTED = "CONNECTED\nversion:1.2\nheart-beat:10000,10000\n\n\0";

describe("createChatSocket", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeWebSocket.instances = [];
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  // 연결 준비: activate → (비동기 beforeConnect) → 소켓 생성 → open
  const setup = async () => {
    const onConnect = vi.fn();
    const client = createChatSocket({
      brokerURL: "ws://test",
      webSocketFactory: () => new FakeWebSocket() as unknown as WebSocket,
      getConnectHeaders: async () => ({ ticket: "abc" }),
      onConnect,
    });
    client.activate();
    await vi.advanceTimersByTimeAsync(0); // beforeConnect(Promise)가 끝나고 소켓이 만들어질 때까지
    const socket = FakeWebSocket.instances[0];
    socket.open();
    return { client, socket, onConnect };
  };

  it("연결하면 티켓을 CONNECT 헤더에 담아 보낸다", async () => {
    const { client, socket } = await setup();

    const connectFrame = socket.sent.find((frame) => frame.startsWith("CONNECT"));
    expect(connectFrame).toContain("ticket:abc");

    await client.deactivate({ force: true });
  });

  it("서버가 CONNECTED를 보내면 onConnect를 client와 함께 호출한다", async () => {
    const { client, socket, onConnect } = await setup();

    socket.receive(CONNECTED);

    expect(onConnect).toHaveBeenCalledWith(client);
    await client.deactivate({ force: true });
  });

  it("연결이 끊기면 5초 뒤 새 소켓으로 다시 연결한다", async () => {
    const { client, socket } = await setup();
    socket.receive(CONNECTED);

    socket.drop();
    await vi.advanceTimersByTimeAsync(5000);

    expect(FakeWebSocket.instances).toHaveLength(2);
    await client.deactivate({ force: true });
  });
});

describe("createChatSocket 재연결", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeWebSocket.instances = [];
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const create = () => {
    const onDisconnect = vi.fn();
    const client = createChatSocket({
      brokerURL: "ws://test",
      webSocketFactory: () => new FakeWebSocket() as unknown as WebSocket,
      getConnectHeaders: async () => ({ ticket: "abc" }),
      onConnect: vi.fn(),
      onDisconnect,
    });
    return { client, onDisconnect };
  };

  /** 가장 최근 소켓을 핸드셰이크 실패처럼 끊고, 다음 재연결 시도까지 시간을 보낸다 */
  const failLatest = async (wait: number) => {
    FakeWebSocket.instances.at(-1)!.drop();
    await vi.advanceTimersByTimeAsync(wait);
  };

  it("재연결 간격을 5초부터 두 배씩 늘린다", async () => {
    const { client } = create();
    client.activate();
    await vi.advanceTimersByTimeAsync(0);

    await failLatest(5000);
    expect(FakeWebSocket.instances).toHaveLength(2);
    await failLatest(9999);
    expect(FakeWebSocket.instances).toHaveLength(2); // 두 번째는 10초를 기다린다
    await vi.advanceTimersByTimeAsync(1);
    expect(FakeWebSocket.instances).toHaveLength(3);

    await client.deactivate({ force: true });
  });

  it("연속으로 실패해도 멈추지 않고 최대 30초 간격으로 계속 다시 연결한다", async () => {
    const { client } = create();
    client.activate();
    await vi.advanceTimersByTimeAsync(0);

    for (const wait of [5000, 10000, 20000, 30000, 30000, 30000, 30000]) await failLatest(wait);

    expect(client.active).toBe(true);
    expect(FakeWebSocket.instances).toHaveLength(8);
    await failLatest(29_999);
    expect(FakeWebSocket.instances).toHaveLength(8); // 30초보다 길게 기다리지 않는다
    await vi.advanceTimersByTimeAsync(1);
    expect(FakeWebSocket.instances).toHaveLength(9);

    await client.deactivate({ force: true });
  });

  it("하트비트가 끊기면 닫힘을 기다리지 않고 소켓을 버린 뒤 다시 연결한다", async () => {
    const { client, onDisconnect } = create();
    client.activate();
    await vi.advanceTimersByTimeAsync(0);
    const socket = FakeWebSocket.instances[0];
    socket.open();
    socket.receive(CONNECTED);
    // 네트워크가 죽어 close()를 불러도 닫힘 이벤트가 오지 않는 소켓
    socket.close = () => undefined;

    await vi.advanceTimersByTimeAsync(30_000); // 하트비트 10초 × 허용 2배를 넘긴다

    expect(onDisconnect).toHaveBeenCalledOnce();
    expect(client.connected).toBe(false);
    await vi.advanceTimersByTimeAsync(5000);
    expect(FakeWebSocket.instances.length).toBeGreaterThanOrEqual(2);

    await client.deactivate({ force: true });
  });
});

describe("reconnectNow", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeWebSocket.instances = [];
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const create = () =>
    createChatSocket({
      brokerURL: "ws://test",
      webSocketFactory: () => new FakeWebSocket() as unknown as WebSocket,
      getConnectHeaders: async () => ({ ticket: "abc" }),
      onConnect: vi.fn(),
    });

  it("재연결 간격을 기다리지 않고 바로 연결하고, 간격을 5초부터 다시 센다", async () => {
    const client = create();
    client.activate();
    await vi.advanceTimersByTimeAsync(0);
    for (const wait of [5000, 10000, 20000]) {
      FakeWebSocket.instances.at(-1)!.drop();
      await vi.advanceTimersByTimeAsync(wait);
    }
    FakeWebSocket.instances.at(-1)!.drop(); // 이제 30초를 기다리는 중
    expect(FakeWebSocket.instances).toHaveLength(4);

    await reconnectNow(client);
    await vi.advanceTimersByTimeAsync(0);
    expect(FakeWebSocket.instances).toHaveLength(5);

    FakeWebSocket.instances.at(-1)!.drop();
    await vi.advanceTimersByTimeAsync(5000);
    expect(FakeWebSocket.instances).toHaveLength(6);

    await client.deactivate({ force: true });
  });

  it("멈춘 client도 다시 시작한다", async () => {
    const client = create();
    client.activate();
    await vi.advanceTimersByTimeAsync(0);
    await client.deactivate({ force: true });
    expect(client.active).toBe(false);

    await reconnectNow(client);
    await vi.advanceTimersByTimeAsync(0);

    expect(client.active).toBe(true);
    expect(FakeWebSocket.instances).toHaveLength(2);
    await client.deactivate({ force: true });
  });

  it("연결돼 있으면 아무것도 하지 않는다", async () => {
    const client = create();
    client.activate();
    await vi.advanceTimersByTimeAsync(0);
    FakeWebSocket.instances[0].open();
    FakeWebSocket.instances[0].receive(CONNECTED);

    await reconnectNow(client);
    await vi.advanceTimersByTimeAsync(0);

    expect(client.connected).toBe(true);
    expect(FakeWebSocket.instances).toHaveLength(1);
    await client.deactivate({ force: true });
  });
});

describe("watchResume", () => {
  let doc: EventTarget & { visibilityState: string };
  let win: EventTarget;
  beforeEach(() => {
    win = new EventTarget();
    doc = Object.assign(new EventTarget(), { visibilityState: "visible" });
    vi.stubGlobal("window", win);
    vi.stubGlobal("document", doc);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("네트워크가 돌아오거나 화면이 다시 보이면 onResume을 부른다", () => {
    const onResume = vi.fn();
    const stop = watchResume(onResume);

    win.dispatchEvent(new Event("online"));
    doc.visibilityState = "hidden";
    doc.dispatchEvent(new Event("visibilitychange"));
    expect(onResume).toHaveBeenCalledTimes(1); // 숨겨질 때는 부르지 않는다
    doc.visibilityState = "visible";
    doc.dispatchEvent(new Event("visibilitychange"));
    expect(onResume).toHaveBeenCalledTimes(2);

    stop();
    win.dispatchEvent(new Event("online"));
    doc.dispatchEvent(new Event("visibilitychange"));
    expect(onResume).toHaveBeenCalledTimes(2);
  });
});

describe("createChatSocket 에러 처리", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeWebSocket.instances = [];
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("ERROR 프레임의 code·message 헤더를 onError로 넘긴다", async () => {
    const onError = vi.fn();
    const client = createChatSocket({
      brokerURL: "ws://test",
      webSocketFactory: () => new FakeWebSocket() as unknown as WebSocket,
      getConnectHeaders: async () => ({ ticket: "abc" }),
      onConnect: vi.fn(),
      onError,
    });
    client.activate();
    await vi.advanceTimersByTimeAsync(0);
    const socket = FakeWebSocket.instances[0];
    socket.open();

    socket.receive("ERROR\ncode:CHAT_008\nmessage:만료된 티켓\n\n\0");

    expect(onError).toHaveBeenCalledWith({ code: "CHAT_008", message: "만료된 티켓" }, client);
    await client.deactivate({ force: true });
  });
});
