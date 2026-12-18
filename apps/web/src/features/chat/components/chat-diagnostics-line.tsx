"use client";

import { type ChatDiagnostics, formatDiagnostics } from "../chat-diagnostics";

/**
 * 진단(임시): 연결이 안 될 때 안내 줄 아래 작은 회색 글씨로 원인을 보인다. 누르면 복사한다.
 * 확인이 끝나면 이 컴포넌트와 chat-diagnostics.ts를 지운다.
 */
export function ChatDiagnosticsLine({ diagnostics }: { diagnostics: ChatDiagnostics }) {
  const text = formatDiagnostics(diagnostics, process.env.NEXT_PUBLIC_WS_URL ?? "");
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard?.writeText(text).catch(() => undefined)}
      aria-label="연결 진단 정보 복사"
      className="text-body-2xs text-fg-tertiary bg-surface-secondary block w-full px-4 pb-2 text-left break-all select-text"
    >
      진단 · {text}
    </button>
  );
}
