/**
 * 채팅 연결 진단(임시). 실기기에서 셀룰러 연결 실패 원인을 보려고 넣었다.
 * 확인이 끝나면 이 파일, components/chat-diagnostics-line.tsx, 그리고 'diagnostics'로 찾은 연결 코드만 지우면 된다.
 *
 * 티켓 값·토큰·프레임 원문은 담지 않는다. 단계와 실패 이유(상태 코드·에러 코드·닫힘 코드)만 담는다.
 */

/** chat-socket이 알려 주는 연결 과정의 사건 */
export type ChatSocketEvent =
  | { type: "ticket" } // 티켓 요청 시작(연결 시도 한 번)
  | { type: "ticket-failed"; reason: string }
  | { type: "ticket-timeout" }
  | { type: "socket" } // 소켓 열기 시작
  | { type: "socket-open" } // 소켓 열림, CONNECTED 기다리는 중
  | { type: "connected" }
  | { type: "connect-timeout" }
  | { type: "heartbeat-lost" }
  | { type: "close"; code: number; reason: string; wasClean: boolean }
  | { type: "stomp-error"; code: string | undefined; message: string };

export type ChatPhase = "idle" | "ticket" | "socket" | "connect" | "connected";

export type ChatDiagnostics = {
  phase: ChatPhase;
  /** 연결 시도 횟수(첫 시도 포함) */
  attempts: number;
  /** 최근 실패 이유. 새 것이 앞 */
  failures: string[];
  /** 마지막 소켓 열기 시작 시각(Date.now) */
  socketStartedAt: number | null;
  /** 마지막 소켓이 열기 시작부터 닫힐 때까지 걸린 ms */
  socketMs: number | null;
};

export const initialDiagnostics: ChatDiagnostics = {
  phase: "idle",
  attempts: 0,
  failures: [],
  socketStartedAt: null,
  socketMs: null,
};

const MAX_FAILURES = 3;
const PHASE_LABEL: Record<ChatPhase, string> = {
  idle: "시작 전",
  ticket: "티켓 요청",
  socket: "소켓 열기",
  connect: "CONNECT 대기",
  connected: "연결됨",
};

const fail = (d: ChatDiagnostics, reason: string): ChatDiagnostics => ({
  ...d,
  failures: [reason, ...d.failures].slice(0, MAX_FAILURES),
});

/** 사건 하나를 진단 상태에 반영한다 */
export function applySocketEvent(d: ChatDiagnostics, event: ChatSocketEvent): ChatDiagnostics {
  switch (event.type) {
    case "ticket":
      return { ...d, phase: "ticket", attempts: d.attempts + 1 };
    case "ticket-failed":
      return fail(d, `티켓 ${event.reason}`);
    case "ticket-timeout":
      return fail(d, "티켓 시간 초과");
    case "socket":
      return { ...d, phase: "socket", socketStartedAt: Date.now() };
    case "socket-open":
      return { ...d, phase: "connect" };
    case "connected":
      return { ...d, phase: "connected" };
    case "connect-timeout":
      return fail(d, `연결 시간 초과(${PHASE_LABEL[d.phase]})`);
    case "heartbeat-lost":
      return fail(d, "하트비트 끊김");
    case "close":
      return fail(
        {
          ...d,
          socketMs: d.socketStartedAt === null ? null : Date.now() - d.socketStartedAt,
          socketStartedAt: null,
        },
        `소켓 닫힘 ${event.code}${event.reason ? ` ${event.reason.slice(0, 40)}` : ""} clean=${event.wasClean}`,
      );
    case "stomp-error":
      return fail(d, `STOMP ${event.code ?? "-"} ${event.message.slice(0, 60)}`);
  }
}

/** 티켓 요청 실패를 짧게. ApiError면 상태·코드, 그 밖에는 에러 이름·메시지 */
export function describeTicketError(cause: unknown) {
  if (cause && typeof cause === "object" && "status" in cause && "code" in cause) {
    return `${String(cause.status)} ${String(cause.code)}`;
  }
  if (cause instanceof Error) return `${cause.name} ${cause.message.slice(0, 40)}`;
  return "알 수 없는 오류";
}

/** 웹 빌드 커밋 앞 7자리(배포 때 넣음). 없으면 "-" */
export const webVersion = () =>
  (
    process.env.NEXT_PUBLIC_APP_COMMIT ||
    process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ||
    "-"
  ).slice(0, 7);

/** 화면·콘솔에 남길 한 줄. 지금의 네트워크 상태와 웹 버전을 함께 붙인다 */
export function formatDiagnostics(d: ChatDiagnostics, brokerURL: string) {
  const nav = typeof navigator === "undefined" ? undefined : navigator;
  const connectionType =
    (nav as (Navigator & { connection?: { type?: string } }) | undefined)?.connection?.type ?? "-";
  let host = "-";
  try {
    host = new URL(brokerURL).host;
  } catch {
    // 주소가 비어 있으면 그대로 "-"
  }
  return [
    `단계 ${PHASE_LABEL[d.phase]}`,
    `시도 ${d.attempts}`,
    `소켓 ${d.socketMs ?? "-"}ms`,
    `원인 ${d.failures.length ? d.failures.join(" ← ") : "-"}`,
    `online=${nav?.onLine ?? "-"}`,
    `망=${connectionType}`,
    `ws=${host}`,
    `웹=${webVersion()}`,
  ].join(" · ");
}
