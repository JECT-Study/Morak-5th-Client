"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 화면 아래에 잠깐 뜨는 알림(Figma "Toast/" `4837:3558`). 짙은 면 + 흰 글자 14, 높이 44, 모서리 8.
 * 상태 변화만 알리고 누르는 요소가 없어 role="status"로 읽힌다.
 */
export function Toast({ message }: { message: string | null }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4"
      style={{ bottom: "calc(var(--safe-area-bottom) + 50px)" }}
    >
      {message && (
        <p className="bg-surface-inverse text-fg-inverse text-body-sm font-body-normal rounded-8 motion-safe:animate-fade-in flex min-h-11 w-full max-w-[343px] items-center px-4 py-3">
          {message}
        </p>
      )}
    </div>
  );
}

/** 토스트 문구와 띄우기 함수. 띄운 뒤 duration(ms)이 지나면 사라진다. */
export function useToast(duration = 2500) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const show = useCallback(
    (next: string) => {
      clearTimeout(timer.current);
      setMessage(next);
      timer.current = setTimeout(() => setMessage(null), duration);
    },
    [duration],
  );

  return { message, show };
}
