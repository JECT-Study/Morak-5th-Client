import { Client, ReconnectionTimeMode } from "@stomp/stompjs";

import type { ChatSocketEvent } from "./chat-diagnostics";

type CreateChatSocketOptions = {
  brokerURL: string;
  getConnectHeaders: () => Promise<Record<string, string>>; // 연결할 때마다 티켓을 새로 받음
  webSocketFactory?: () => WebSocket; // 테스트에서 가짜 소켓 주입
  onConnect: (client: Client) => void; // 연결·재연결될 때마다 호출
  onDisconnect?: () => void;
  /**
   * 서버가 STOMP ERROR 프레임을 보냈을 때. 서버는 ERROR 뒤 연결을 닫고, client는 reconnectDelay 후 다시 연결한다.
   * 다시 연결해도 소용없는 에러(예: 참가자가 아님)면 받는 쪽에서 client.deactivate()로 멈춘다.
   */
  onError?: (error: { code: string | undefined; message: string }, client: Client) => void;
  /** 진단(임시): 연결 과정의 사건. 티켓 값·프레임 원문은 넘기지 않는다 */
  onDiagnostic?: (event: ChatSocketEvent) => void;
};

/**
 * 소켓을 연 뒤 이 시간 안에 CONNECTED를 받지 못하면 소켓을 버리고 다시 연결한다.
 * 네트워크가 바뀌는 중(와이파이 → 데이터)에 연 소켓은 열리지도 닫히지도 않은 채 멈출 수 있다.
 */
export const CONNECT_TIMEOUT = 10_000;
/**
 * 티켓을 이 시간 안에 받지 못하면 티켓 없이 연결을 시도한다(서버가 CHAT_008로 거절하면 다시 연결한다).
 * 바뀌기 전 네트워크에 묶인 요청은 응답 없이 멈출 수 있는데, 기다리는 동안은 재연결도 시작되지 않는다.
 */
export const TICKET_TIMEOUT = 10_000;

/** 시간 안에 끝나지 않으면 fallback으로 끝낸다 */
const withTimeout = <T>(promise: Promise<T>, ms: number, fallback: T, onTimeout?: () => void) =>
  new Promise<T>((resolve) => {
    const timer = setTimeout(() => {
      onTimeout?.();
      resolve(fallback);
    }, ms);
    promise.then(resolve, () => resolve(fallback)).finally(() => clearTimeout(timer));
  });

/**
 * 채팅 STOMP 클라이언트. 끊기면 멈추지 않고 계속 다시 연결한다(받는 쪽이 deactivate하기 전까지).
 * 다시 연결할 때마다 beforeConnect에서 티켓을 새로 받는다.
 */
export function createChatSocket(options: CreateChatSocketOptions): Client {
  const diagnose = options.onDiagnostic ?? (() => undefined);
  const client = new Client({
    brokerURL: options.brokerURL,
    webSocketFactory: options.webSocketFactory,
    // 5초부터 두 배씩 늘려 최대 30초 간격으로 다시 연결한다. 연결되면 5초로 돌아간다.
    reconnectDelay: 5000,
    reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL,
    maxReconnectDelay: 30_000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    // 하트비트가 끊기면 닫힘 응답을 기다리지 않고 소켓을 버린다.
    // 네트워크가 죽은 소켓은 close()가 오래 걸려 그동안 '연결됨'으로 남고 재연결도 시작되지 않는다.
    discardWebsocketOnCommFailure: true,
    connectionTimeout: CONNECT_TIMEOUT,
    beforeConnect: async (c) => {
      diagnose({ type: "ticket" });
      c.connectHeaders = await withTimeout(options.getConnectHeaders(), TICKET_TIMEOUT, {}, () =>
        diagnose({ type: "ticket-timeout" }),
      );
    },
    // 진단(임시): 소켓 열기·열림·연결 시간 초과는 stompjs가 debug 문구로만 알린다.
    // 정해진 문구만 맞춰 보고, 프레임 원문(티켓이 들어 있다)은 어디에도 남기지 않는다.
    debug: (message) => {
      if (message === "Opening Web Socket...") diagnose({ type: "socket" });
      else if (message === "Web Socket Opened...") diagnose({ type: "socket-open" });
      else if (message.startsWith("Connection not established in")) {
        diagnose({ type: "connect-timeout" });
      }
    },
    onHeartbeatLost: () => diagnose({ type: "heartbeat-lost" }),
    onConnect: () => {
      diagnose({ type: "connected" });
      options.onConnect(client);
    },
    onWebSocketClose: (event: CloseEvent) => {
      diagnose({
        type: "close",
        code: event.code,
        reason: event.reason,
        wasClean: event.wasClean,
      });
      options.onDisconnect?.();
    },
    onStompError: (frame) => {
      diagnose({
        type: "stomp-error",
        code: frame.headers.code,
        message: frame.headers.message ?? "STOMP error",
      });
      // 백엔드는 에러 코드를 code 헤더로 보낸다 (예: CHAT_008 티켓 만료)
      options.onError?.(
        { code: frame.headers.code, message: frame.headers.message ?? "STOMP error" },
        client,
      );
    },
  });

  return client;
}

/**
 * 기다리던 재연결 간격을 버리고 지금 바로 다시 연결한다(간격도 5초부터 다시 센다).
 * 멈춘(deactivate) client도 다시 시작한다. 이미 연결돼 있으면 그대로 두고,
 * force면 연결돼 보여도 소켓을 버리고 새로 연결한다(네트워크가 바뀌어 옛 소켓이 죽었을 때).
 */
export async function reconnectNow(client: Client, { force = false } = {}) {
  if (client.connected && !force) return;
  await client.deactivate({ force: true });
  client.activate();
}

/** navigator.connection(Network Information API). Android Chrome·WebView에만 있고 iOS에는 없다 */
type NetworkConnection = EventTarget & { type?: string };

/**
 * 화면이 다시 보이면(visibilitychange → visible) onResume을,
 * 네트워크가 바뀌면 onNetworkChange를 부른다. 해제 함수를 돌려준다.
 * - online: 끊겼다가 돌아온 것이므로 그 사이의 소켓은 믿을 수 없다.
 * - navigator.connection change에서 종류(type: wifi·cellular 등)가 바뀜: 와이파이 → 데이터 전환.
 *   기기는 계속 online이라 online 이벤트가 오지 않고, 옛 소켓은 닫힘 이벤트 없이 남을 수 있다.
 *   종류가 그대로인 change(속도 추정치 변화)는 onResume으로 본다.
 * 앱 WebView가 백그라운드에서 돌아올 때도 visibilitychange가 온다.
 */
export function watchResume(onResume: () => void, onNetworkChange: () => void = onResume) {
  const connection = (navigator as Navigator & { connection?: NetworkConnection }).connection;
  let connectionType = connection?.type;
  const onVisibilityChange = () => {
    if (document.visibilityState === "visible") onResume();
  };
  const onConnectionChange = () => {
    if (connection?.type === connectionType) return onResume();
    connectionType = connection?.type;
    onNetworkChange();
  };
  window.addEventListener("online", onNetworkChange);
  document.addEventListener("visibilitychange", onVisibilityChange);
  connection?.addEventListener("change", onConnectionChange);
  return () => {
    window.removeEventListener("online", onNetworkChange);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    connection?.removeEventListener("change", onConnectionChange);
  };
}
