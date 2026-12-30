/**
 * 연결 검사(임시). 셀룰러에서 채팅 소켓이 바로 닫히는 원인을 가르려고, 누를 때만 아래를 차례로 해 본다.
 * 1. HTTPS + IP  2. 웹소켓 + IP  3. 웹소켓 + IP + STOMP 서브프로토콜  4. 웹소켓 + 도메인(공개 에코 서버)
 * 연결만 하고 바로 닫는다. 티켓·토큰·쿠키·채팅 내용은 보내지 않는다(데이터 프레임도 보내지 않는다).
 * 진단(chat-diagnostics.ts, components/chat-diagnostics-line.tsx)과 함께 지운다.
 */

export const PROBE_TIMEOUT = 8000;
/** 연결만 확인하는 공개 에코 서버(2026-12-30 열림 확인). 데이터는 보내지 않는다 */
export const ECHO_URL = "wss://ws.postman-echo.com/raw";

export type ProbeResult = { name: string; ok: boolean; ms: number; detail: string };

type SocketFactory = (url: string, protocols?: string | string[]) => WebSocket;

/** 채팅 소켓 주소에서 같은 호스트의 헬스 체크 주소를 만든다 */
export function healthUrlOf(wsUrl: string) {
  const url = new URL(wsUrl);
  return `https://${url.host}/actuator/health`;
}

/** HTTPS 요청 하나. no-cors라 응답 내용은 읽지 않고, 닿았는지만 본다 */
export async function probeFetch(name: string, url: string, timeout = PROBE_TIMEOUT) {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      mode: "no-cors",
      cache: "no-store",
      credentials: "omit",
      signal: controller.signal,
    });
    return { name, ok: true, ms: Date.now() - started, detail: response.type };
  } catch (cause) {
    const detail = controller.signal.aborted
      ? "시간 초과"
      : cause instanceof Error
        ? `${cause.name} ${cause.message.slice(0, 40)}`
        : "실패";
    return { name, ok: false, ms: Date.now() - started, detail };
  } finally {
    clearTimeout(timer);
  }
}

/** 웹소켓을 열어 보고 열리면 바로 닫는다. 열리기 전에 닫히면 닫힘 코드를 적는다 */
export function probeWebSocket(
  name: string,
  url: string,
  protocols?: string | string[],
  create: SocketFactory = (u, p) => new WebSocket(u, p),
  timeout = PROBE_TIMEOUT,
): Promise<ProbeResult> {
  const started = Date.now();
  return new Promise((resolve) => {
    let done = false;
    const finish = (ok: boolean, detail: string) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve({ name, ok, ms: Date.now() - started, detail });
    };
    let socket: WebSocket;
    try {
      socket = create(url, protocols);
    } catch (cause) {
      resolve({
        name,
        ok: false,
        ms: 0,
        detail: cause instanceof Error ? cause.name : "생성 실패",
      });
      return;
    }
    const timer = setTimeout(() => {
      finish(false, "시간 초과");
      socket.close();
    }, timeout);
    socket.onopen = () => {
      finish(true, `열림 protocol=${socket.protocol || "-"}`);
      socket.close();
    };
    socket.onclose = (event) =>
      finish(
        false,
        `닫힘 ${event.code}${event.reason ? ` ${event.reason.slice(0, 40)}` : ""} clean=${event.wasClean}`,
      );
  });
}

/** 네 검사를 차례로 한다. 하나 끝날 때마다 onResult를 부른다 */
export async function runProbes(
  wsUrl: string,
  onResult: (result: ProbeResult) => void,
  create?: SocketFactory,
) {
  let healthUrl: string;
  try {
    healthUrl = healthUrlOf(wsUrl);
  } catch {
    onResult({ name: "채팅 주소", ok: false, ms: 0, detail: "NEXT_PUBLIC_WS_URL 없음" });
    return;
  }
  onResult(await probeFetch("HTTPS+IP", healthUrl));
  onResult(await probeWebSocket("WS+IP", wsUrl, undefined, create));
  onResult(await probeWebSocket("WS+IP+STOMP", wsUrl, "v12.stomp", create));
  onResult(await probeWebSocket("WS+도메인", ECHO_URL, undefined, create));
}

/** UA에서 iOS 버전을 뽑는다. iOS가 아니면 "-" */
export function iosVersion(userAgent: string) {
  const match = /OS (\d+)[_.](\d+)(?:[_.](\d+))? like Mac OS X/.exec(userAgent);
  return match ? `iOS ${match.slice(1).filter(Boolean).join(".")}` : "-";
}

/** 복사·표시용 여러 줄. 첫 줄은 기기·웹 버전·실제 채팅 소켓이 열기 시작부터 닫힐 때까지 걸린 시간 */
export function formatProbeReport(
  results: ProbeResult[],
  context: { userAgent: string; web: string; chatSocketMs: number | null },
) {
  const head = [
    `검사 · ${iosVersion(context.userAgent)}`,
    `웹=${context.web}`,
    `채팅 소켓 ${context.chatSocketMs ?? "-"}ms`,
  ].join(" · ");
  const lines = results.map(
    (r, i) => `${i + 1}. ${r.name} ${r.ok ? "성공" : "실패"} ${r.ms}ms ${r.detail}`,
  );
  return [head, ...lines].join("\n");
}
