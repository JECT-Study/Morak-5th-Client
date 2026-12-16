import { Client, ReconnectionTimeMode } from "@stomp/stompjs";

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
};

/**
 * 채팅 STOMP 클라이언트. 끊기면 멈추지 않고 계속 다시 연결한다(받는 쪽이 deactivate하기 전까지).
 * 다시 연결할 때마다 beforeConnect에서 티켓을 새로 받는다.
 */
export function createChatSocket(options: CreateChatSocketOptions): Client {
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
    beforeConnect: async (c) => {
      c.connectHeaders = await options.getConnectHeaders();
    },
    onConnect: () => options.onConnect(client),
    onWebSocketClose: () => options.onDisconnect?.(),
    onStompError: (frame) => {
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
 * 멈춘(deactivate) client도 다시 시작한다. 이미 연결돼 있으면 그대로 둔다.
 */
export async function reconnectNow(client: Client) {
  if (client.connected) return;
  await client.deactivate({ force: true });
  client.activate();
}

/**
 * 네트워크가 돌아오거나(online) 화면이 다시 보이면(visibilitychange → visible) onResume을 부른다.
 * 앱 WebView가 백그라운드에서 돌아올 때도 visibilitychange가 온다. 해제 함수를 돌려준다.
 */
export function watchResume(onResume: () => void) {
  const onVisibilityChange = () => {
    if (document.visibilityState === "visible") onResume();
  };
  window.addEventListener("online", onResume);
  document.addEventListener("visibilitychange", onVisibilityChange);
  return () => {
    window.removeEventListener("online", onResume);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
}
