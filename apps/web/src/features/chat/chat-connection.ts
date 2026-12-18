import type { Client } from "@stomp/stompjs";

import { ApiError } from "@/shared/api/client";
import { isSessionGone } from "@/shared/api/refresh";

import { fetchChatTicket } from "./chat-api";
import {
  applySocketEvent,
  type ChatDiagnostics,
  describeTicketError,
  formatDiagnostics,
  initialDiagnostics,
} from "./chat-diagnostics";
import { createChatSocket, reconnectNow, watchResume } from "./chat-socket";

export type ChatStatus = "connecting" | "connected" | "disconnected" | "error";

export type ChatConnectionState = {
  status: ChatStatus;
  /** 다시 연결해도 소용없는 에러(예: 참가자가 아님). 있으면 화면에서 접근 불가 안내 */
  error: { code: string; message: string } | null;
  /** 끊긴 뒤 RECONNECT_STALL_TIMEOUT 넘게 다시 연결하지 못했는지(status는 disconnected). 다시 연결 버튼을 보인다 */
  stalled: boolean;
};

/** 끊긴 뒤 이 시간 동안 다시 연결하지 못하면 "연결이 끊겼어요"와 다시 연결 버튼을 보인다(자동 재연결은 계속) */
export const RECONNECT_STALL_TIMEOUT = 30_000;

/**
 * 연결 에러 중 새 티켓으로 다시 연결하면 되는 것 (티켓 만료·인증 안 됨).
 * code가 없는 에러(서버 내부 오류 등)도 다시 연결한다. 그 밖의 code(예: 참가자가 아님)는 재연결을 멈춘다.
 */
const RETRYABLE_CONNECT_ERRORS = new Set(["CHAT_008", "CHAT_009"]);

/** STOMP ERROR를 받은 뒤 다시 연결할지 */
export const isRetryableStompError = (code: string | undefined) =>
  !code || RETRYABLE_CONNECT_ERRORS.has(code);

/**
 * 티켓을 받지 못한 이유가 다시 연결해도 소용없는 것인지.
 * request가 401이면 토큰을 재발급해 한 번 더 받는다. 재발급이 서버에서 401로 거절됐으면(isSessionGone) 로그인 만료다.
 * 재발급이 네트워크 오류·시간 초과로 실패해도 request는 401을 던지는데, 네트워크 전환 중일 수 있어 다시 연결한다.
 * 403은 온보딩 전이다. 그 밖의 실패(네트워크·서버 오류)는 다음 재연결 때 다시 받는다.
 */
export const isFatalTicketError = (cause: unknown): cause is ApiError =>
  cause instanceof ApiError && ((cause.status === 401 && isSessionGone()) || cause.status === 403);

type OpenChatConnectionOptions = {
  brokerURL: string;
  webSocketFactory?: () => WebSocket; // 테스트에서 가짜 소켓 주입
  /** 화면에 보일 연결 상태가 바뀔 때마다 */
  onState: (state: ChatConnectionState) => void;
  /** 연결·재연결될 때마다. 구독과 놓친 메시지 조회를 여기서 한다 */
  onConnect: (client: Client) => void;
  /** 소켓이 닫힐 때마다(버린 경우 포함) */
  onDisconnect: () => void;
  /** 진단(임시): 연결 과정이 바뀔 때마다. 같은 내용을 콘솔에도 남긴다 */
  onDiagnostics?: (diagnostics: ChatDiagnostics) => void;
};

/**
 * 채팅방 하나의 STOMP 연결과 화면용 연결 상태.
 *
 * 끊기면 5초부터 최대 30초 간격으로 계속 다시 연결하고, 30초 넘게 실패하면 stalled로 다시 연결 버튼을 보인다.
 * 소켓을 버리는 모든 경로(하트비트 끊김·연결 시간 초과·reconnectNow)도 stompjs가 닫힘으로 알려 disconnected가 된다.
 * 화면이 다시 보이거나 네트워크가 바뀌면 바로 연결하고, 에러로 멈춘 연결도 다시 시작한다.
 * 다만 로그인이 끝났거나(재발급이 서버에서 401) 다시 해도 소용없는 에러(403·참가자 아님 등)면 멈춘 채 둔다.
 */
export function openChatConnection(options: OpenChatConnectionOptions) {
  let state: ChatConnectionState = { status: "connecting", error: null, stalled: false };
  /** 다시 연결해도 소용없는 에러로 멈췄는지. 화면 복귀·네트워크 변경에도 다시 시작하지 않는다 */
  let permanentStop = false;
  /** 끊긴 뒤 stalled로 바꿀 타이머. 끊길 때마다가 아니라 처음 끊긴 때부터 센다 */
  let stallTimer: ReturnType<typeof setTimeout> | null = null;
  let diagnostics = initialDiagnostics;
  const diagnose = (event: Parameters<typeof applySocketEvent>[1]) => {
    diagnostics = applySocketEvent(diagnostics, event);
    options.onDiagnostics?.(diagnostics);
    if (event.type !== "socket" && event.type !== "socket-open") {
      console.info("[chat-diagnostics]", formatDiagnostics(diagnostics, options.brokerURL));
    }
  };

  const update = (next: Partial<ChatConnectionState>) => {
    state = { ...state, ...next };
    options.onState(state);
  };
  const clearStall = () => {
    if (stallTimer) clearTimeout(stallTimer);
    stallTimer = null;
  };
  const stop = (error: { code: string; message: string }, permanent: boolean) => {
    permanentStop = permanent;
    clearStall();
    update({ status: "error", error, stalled: false });
    void client.deactivate();
  };

  const client = createChatSocket({
    brokerURL: options.brokerURL,
    webSocketFactory: options.webSocketFactory,
    onDiagnostic: diagnose,
    // 티켓은 30초·1회용이라 연결할 때마다 새로 받는다
    getConnectHeaders: async (): Promise<Record<string, string>> => {
      try {
        const { ticket } = await fetchChatTicket();
        return { ticket };
      } catch (cause) {
        diagnose({ type: "ticket-failed", reason: describeTicketError(cause) });
        if (isFatalTicketError(cause)) {
          stop({ code: cause.code, message: cause.message }, cause.status === 403);
        }
        return {};
      }
    },
    onConnect: (c) => {
      permanentStop = false;
      clearStall();
      update({ status: "connected", error: null, stalled: false });
      options.onConnect(c);
    },
    onDisconnect: () => {
      options.onDisconnect();
      if (state.status === "error") return;
      if (state.status !== "disconnected") update({ status: "disconnected" });
      stallTimer ??= setTimeout(() => update({ stalled: true }), RECONNECT_STALL_TIMEOUT);
    },
    onError: ({ code, message }) => {
      if (isRetryableStompError(code)) return; // 재연결하면서 새 티켓을 받는다
      stop({ code: code ?? "UNKNOWN", message }, true);
    },
  });

  /** 상태를 "연결 중"으로 되돌리고 바로 다시 연결한다 */
  const restart = (force: boolean) => {
    permanentStop = false;
    clearStall();
    update({ status: "connecting", error: null, stalled: false });
    void reconnectNow(client, { force });
  };

  // 재연결 간격을 기다리지 않고 바로 다시 연결한다.
  // 네트워크가 바뀌면 연결돼 보여도 옛 소켓을 버린다(하트비트로 알아채려면 최대 30초가 걸린다).
  const resume = (force: boolean) => {
    if (client.active) {
      void reconnectNow(client, { force });
      return;
    }
    if (permanentStop || isSessionGone()) return;
    restart(force);
  };

  client.activate();
  const stopWatching = watchResume(
    () => resume(false),
    () => resume(true),
  );

  return {
    client,
    /** 사용자가 "다시 연결"을 누르면 멈췄거나 기다리던 연결을 바로 다시 시작한다 */
    reconnect: () => {
      if (!client.connected) restart(false);
    },
    close: () => {
      stopWatching();
      clearStall();
      void client.deactivate();
    },
  };
}
