// features/chat/__test__/chat-probe.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ECHO_URL,
  PROBE_TIMEOUT,
  type ProbeResult,
  formatProbeReport,
  healthUrlOf,
  iosVersion,
  probeWebSocket,
  runProbes,
} from "../chat-probe";
import { FakeWebSocket } from "./fake-websocket";

const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";

describe("결과 정리", () => {
  it("헬스 체크 주소는 채팅 소켓과 같은 호스트의 https다", () => {
    expect(healthUrlOf("wss://54.180.20.46/ws")).toBe("https://54.180.20.46/actuator/health");
  });

  it("UA에서 iOS 버전을 뽑고, iOS가 아니면 -", () => {
    expect(iosVersion(IPHONE_UA)).toBe("iOS 18.2.1");
    expect(iosVersion("Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)")).toBe("iOS 17.5");
    expect(iosVersion("Mozilla/5.0 (Linux; Android 14)")).toBe("-");
  });

  it("첫 줄에 기기·웹 버전·채팅 소켓 시간을, 아래에 검사마다 한 줄을 적는다", () => {
    const results: ProbeResult[] = [
      { name: "HTTPS+IP", ok: true, ms: 120, detail: "opaque" },
      { name: "WS+IP", ok: false, ms: 35, detail: "닫힘 1006 clean=false" },
    ];
    expect(
      formatProbeReport(results, { userAgent: IPHONE_UA, web: "3c38c61", chatSocketMs: 42 }),
    ).toBe(
      [
        "검사 · iOS 18.2.1 · 웹=3c38c61 · 채팅 소켓 42ms",
        "1. HTTPS+IP 성공 120ms opaque",
        "2. WS+IP 실패 35ms 닫힘 1006 clean=false",
      ].join("\n"),
    );
    expect(formatProbeReport([], { userAgent: "", web: "-", chatSocketMs: null })).toBe(
      "검사 · - · 웹=- · 채팅 소켓 -ms",
    );
  });
});

describe("검사 실행", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeWebSocket.instances = [];
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const create = (url: string, protocols?: string | string[]) => {
    const socket = new FakeWebSocket();
    Object.assign(socket, { url, requested: protocols });
    return socket as unknown as WebSocket;
  };

  it("열리면 성공으로 적고 바로 닫는다. 아무 데이터도 보내지 않는다", async () => {
    const pending = probeWebSocket("WS+IP", "wss://h/ws", "v12.stomp", create);
    const socket = FakeWebSocket.instances[0];
    socket.protocol = "v12.stomp";
    await vi.advanceTimersByTimeAsync(30);
    socket.open();
    const result = await pending;
    expect(result).toEqual({ name: "WS+IP", ok: true, ms: 30, detail: "열림 protocol=v12.stomp" });
    expect(socket.readyState).toBe(3);
    expect(socket.sent).toEqual([]);
  });

  it("열리기 전에 닫히면 닫힘 코드를, 8초 안에 아무 일도 없으면 시간 초과를 적는다", async () => {
    const dropped = probeWebSocket("WS+IP", "wss://h/ws", undefined, create);
    FakeWebSocket.instances[0].drop();
    expect(await dropped).toMatchObject({ ok: false, detail: "닫힘 1006 clean=false" });

    const hung = probeWebSocket("WS+IP", "wss://h/ws", undefined, create);
    await vi.advanceTimersByTimeAsync(PROBE_TIMEOUT);
    expect(await hung).toMatchObject({ ok: false, ms: PROBE_TIMEOUT, detail: "시간 초과" });
  });

  it("네 검사를 차례로 하고, HTTPS는 쿠키 없이 no-cors로 보낸다", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ type: "opaque" });
    vi.stubGlobal("fetch", fetchMock);
    const results: ProbeResult[] = [];
    const done = runProbes("wss://54.180.20.46/ws", (r) => results.push(r), create);

    for (let i = 0; i < 3; i++) {
      await vi.advanceTimersByTimeAsync(0);
      FakeWebSocket.instances[i].open();
    }
    await done;

    expect(fetchMock).toHaveBeenCalledWith(
      "https://54.180.20.46/actuator/health",
      expect.objectContaining({ mode: "no-cors", cache: "no-store", credentials: "omit" }),
    );
    expect(
      FakeWebSocket.instances.map((s) => [
        (s as unknown as { url: string }).url,
        (s as unknown as { requested?: string }).requested,
      ]),
    ).toEqual([
      ["wss://54.180.20.46/ws", undefined],
      ["wss://54.180.20.46/ws", "v12.stomp"],
      [ECHO_URL, undefined],
    ]);
    expect(results.map((r) => [r.name, r.ok])).toEqual([
      ["HTTPS+IP", true],
      ["WS+IP", true],
      ["WS+IP+STOMP", true],
      ["WS+도메인", true],
    ]);
  });
});
