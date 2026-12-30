"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { cn } from "@/shared/lib/utils";
import { ArrowUpFillIcon, ReadOnlyLockIcon } from "@/shared/ui/icons";

type ChatInputProps = {
  /** 보내기에 성공하면(대기열에 들어가면) true를 돌려준다. 그때만 입력을 비운다. */
  onSend: (text: string) => boolean;
  /** 연결 전이면 보낼 수 없다 */
  disabled: boolean;
};

/**
 * 메시지 입력(Figma "bottom_message"). 회색 칸 안에 원형 보내기 버튼.
 * 한글 조합 중 Enter는 글자를 확정하는 키라 보내지 않는다.
 */
export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);
  const touchStarted = useRef(false);
  useEffect(() => {
    const button = sendRef.current;
    const preserveFocus = (event: TouchEvent) => {
      if (document.activeElement === inputRef.current) {
        event.preventDefault();
        touchStarted.current = true;
      }
    };
    button?.addEventListener("touchstart", preserveFocus, { passive: false });
    return () => button?.removeEventListener("touchstart", preserveFocus);
  }, []);
  const canSend = !disabled && text.trim().length > 0;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (canSend && onSend(text)) setText("");
  };

  const preventComposingSubmit = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault();
  };

  return (
    <form
      // 입력바 안을 눌러도 키보드를 남긴다. 바깥을 누르면 KeyboardDismiss가 내린다.
      data-keep-keyboard
      onSubmit={submit}
      className="bg-background-primary sticky bottom-0 px-4 pt-2.5 pb-[calc(var(--safe-area-bottom)+10px)]"
    >
      <div className="bg-surface-secondary rounded-12 flex h-12 items-center gap-2 px-3">
        <input
          ref={inputRef}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={preventComposingSubmit}
          // 연결 전에 눌러 키보드가 뜨면 iOS WebView가 화면을 밀어 올린 채 남아 헤더 뒤로가기가 안 눌린다.
          disabled={disabled}
          maxLength={1000}
          enterKeyHint="send"
          aria-label="메시지 입력"
          placeholder={disabled ? "연결되면 보낼 수 있어요." : "메시지를 입력해주세요."}
          className="text-body-lg font-body-normal text-fg-primary placeholder:text-fg-disabled caret-fg-brand min-w-0 flex-1 bg-transparent outline-none"
        />
        <button
          type="submit"
          ref={sendRef}
          onTouchEnd={(event) => {
            if (!touchStarted.current) return;
            touchStarted.current = false;
            const touch = event.changedTouches[0];
            const target = document.elementFromPoint(touch.clientX, touch.clientY);
            if (target && event.currentTarget.contains(target))
              event.currentTarget.form?.requestSubmit();
          }}
          onTouchCancel={() => {
            touchStarted.current = false;
          }}
          onMouseDown={(event) => {
            if (document.activeElement === inputRef.current) event.preventDefault();
          }}
          aria-label="보내기"
          disabled={!canSend}
          className={cn(
            "rounded-max flex size-6 shrink-0 items-center justify-center transition-colors",
            "text-surface-brand hover:text-surface-brand-hover active:text-surface-brand-pressed",
            "disabled:text-icon-disabled",
            "focus-visible:ring-line-focus focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
          )}
        >
          <ArrowUpFillIcon aria-hidden className="shrink-0" />
        </button>
      </div>
    </form>
  );
}

const READ_ONLY_TEXT = {
  ended: "종료된 챌린지의 채팅기록입니다.",
  left: "퇴장 전 까지의 기록만 확인 할 수 있어요.",
  notice: "퇴장 예정인 챌린지에서는 메시지를 보낼 수 없어요.",
} as const;

export type ReadOnlyReason = keyof typeof READ_ONLY_TEXT;

/** 읽기 전용 안내(Figma "Chat Notice"). 입력창 자리에 보여준다. */
export function ChatReadOnlyNotice({ reason }: { reason: ReadOnlyReason }) {
  return (
    <div className="bg-surface-secondary sticky bottom-0 pb-[var(--safe-area-bottom)]">
      <div className="flex min-h-18.5 items-center justify-center gap-1 px-4 py-3">
        <ReadOnlyLockIcon aria-hidden className="text-icon-disabled shrink-0" />
        <p role="status" className="text-body-lg font-body-strong text-fg-disabled break-keep">
          {READ_ONLY_TEXT[reason]}
        </p>
      </div>
    </div>
  );
}
