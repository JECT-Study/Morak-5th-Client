"use client";

import { useState } from "react";

import { type ChatDiagnostics, formatDiagnostics, webVersion } from "../chat-diagnostics";
import { formatProbeReport, type ProbeResult, runProbes } from "../chat-probe";

/**
 * 진단(임시): 연결이 안 될 때 안내 줄 아래 작은 회색 글씨로 원인을 보인다. 누르면 복사한다.
 * "연결 검사"를 누르면 chat-probe의 네 검사를 차례로 하고 결과를 보인다(결과를 누르면 복사).
 * 확인이 끝나면 이 컴포넌트와 chat-diagnostics.ts, chat-probe.ts를 지운다.
 */
export function ChatDiagnosticsLine({ diagnostics }: { diagnostics: ChatDiagnostics }) {
  const wsUrl = process.env.NEXT_PUBLIC_WS_URL ?? "";
  const text = formatDiagnostics(diagnostics, wsUrl);
  const [results, setResults] = useState<ProbeResult[] | null>(null);
  const [running, setRunning] = useState(false);

  const probe = async () => {
    setRunning(true);
    setResults([]);
    await runProbes(wsUrl, (result) => setResults((prev) => [...(prev ?? []), result]));
    setRunning(false);
  };
  const report =
    results &&
    formatProbeReport(results, {
      userAgent: navigator.userAgent,
      web: webVersion(),
      chatSocketMs: diagnostics.socketMs,
    });
  const copy = (value: string) => navigator.clipboard?.writeText(value).catch(() => undefined);

  return (
    <div className="text-body-2xs text-fg-tertiary bg-surface-secondary px-4 pb-2">
      <button
        type="button"
        onClick={() => copy(text)}
        aria-label="연결 진단 정보 복사"
        className="block w-full text-left break-all select-text"
      >
        진단 · {text}
      </button>
      <button
        type="button"
        onClick={probe}
        disabled={running}
        className="mt-1 underline disabled:no-underline"
      >
        {running ? "연결 검사 중…" : "연결 검사"}
      </button>
      {report && (
        <button
          type="button"
          onClick={() => copy(report)}
          aria-label="연결 검사 결과 복사"
          className="mt-1 block w-full text-left break-all whitespace-pre-line select-text"
        >
          {report}
        </button>
      )}
    </div>
  );
}
