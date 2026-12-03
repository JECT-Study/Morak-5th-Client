import type { ReadOnlyReason } from "./components/chat-input";

/** 서버의 종료일 다음 날 0시(KST) 전송 제한과 참가 상태를 표시한다. */
export function chatReadOnlyReason(
  status: string | null,
  endDate: string,
  today: string,
): ReadOnlyReason | undefined {
  if (status === "EXPELLED") return "left";
  if (status === "EXPEL_NOTICED") return "notice";
  if (status === "COMPLETED" || status === "EARLY_ENDED" || today > endDate) return "ended";
  return undefined;
}
