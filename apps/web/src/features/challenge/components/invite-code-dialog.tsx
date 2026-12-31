"use client";

import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { ApiError } from "@/shared/api/client";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { CloseIcon } from "@/shared/ui/icons";
import { modalOverlayProps } from "@/shared/ui/modal";

import {
  INVITE_CODE_LENGTH,
  inviteCodeFooterState,
  normalizeInviteCode,
  extractInviteCode,
  readInviteCodeInput,
} from "../invite-code";
import { savePendingInvite } from "../pending-invite";
import { lookupErrorMessage, useInviteLookup } from "./invite-entry";

type InviteCodeDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * 초대 코드 입력 모달(Figma Modal/code 4091:2864: 디폴트 7057:27652 · 타이핑 7057:27870 · 활성화 7057:28119).
 * 처음에는 가운데 카드로 뜨고, 칸을 눌러 키보드가 올라오면 시안처럼 키보드 바로 위에 붙는 시트로 바뀐다.
 * 서버 코드는 영문 대문자·숫자 6자리(InviteCodePolicy)라 시안의 숫자 키패드 대신 일반 키보드를 띄우고 대문자로 바꿔 받는다.
 */
export default function InviteCodeDialog({ open, onOpenChange }: InviteCodeDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay {...modalOverlayProps} />
        {/* 닫히면 Content가 내려가 입력값·조회 상태가 처음으로 돌아간다 */}
        <InviteCodeContent />
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function InviteCodeContent() {
  const router = useRouter();
  const contentRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  // input은 입력칸에 들어 있는 그대로의 값(조합 중 글자 포함), code는 그것을 정리한 코드다.
  // 칸 표시·활성화·제출은 모두 code로 해서 조합 중인 한글·소문자가 섞여 제출되지 않게 한다.
  const [input, setInput] = useState("");
  const code = readInviteCodeInput(input);
  const [focused, setFocused] = useState(false);
  // 한글 자판·Gboard는 글자를 조합(composition) 상태로 보낸다. 조합 중에 값을 바꾸면 글자가 겹치거나 사라져서
  // 조합이 끝날 때까지는 받은 그대로 두고, 끝나면 한 번 정리한다.
  const composing = useRef(false);
  const keyboardInset = useKeyboardInset(focused);
  const lookup = useInviteLookup("push");
  const busy = lookup.isPending || lookup.isSuccess;
  const complete = code.length === INVITE_CODE_LENGTH;
  const needsLogin = lookup.error instanceof ApiError && lookup.error.status === 401;
  const errorMessage =
    lookup.isError && !needsLogin ? lookupErrorMessage(lookup.error, false) : null;
  const footer = inviteCodeFooterState({ complete, busy, errorMessage });

  // 로그인하지 않았으면 초대 링크와 같이 코드를 들고 로그인으로 간다. 로그인·온보딩 뒤 PendingInviteRedirect가 이어 준다.
  useEffect(() => {
    if (!needsLogin) return;
    savePendingInvite(normalizeInviteCode(code));
    router.push("/login");
  }, [needsLogin, code, router]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!complete || busy) return;
    lookup.mutate(code);
  };

  // 입력칸은 6칸 위에 투명하게 겹친 input 하나다. 커서는 늘 끝에 둬 중간에 끼어 쓰지 않게 한다.
  const keepCaretAtEnd = () => {
    const input = inputRef.current;
    if (!input) return;
    const end = input.value.length;
    if (input.selectionStart !== end || input.selectionEnd !== end)
      input.setSelectionRange(end, end);
  };

  return (
    <Dialog.Content
      ref={contentRef}
      // 시안의 디폴트는 칸에 포커스가 없는 상태다. 키보드를 바로 띄우지 않고 모달에만 포커스를 둔다.
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        contentRef.current?.focus();
      }}
      style={focused ? { bottom: keyboardInset } : undefined}
      className={cn(
        "bg-background-primary fixed z-[70] flex flex-col items-center gap-3 overflow-hidden outline-none",
        focused
          ? "rounded-t-20 max-w-app inset-x-0 mx-auto w-full pb-[calc(var(--safe-area-bottom)+16px)]"
          : "rounded-20 motion-safe:data-[state=open]:animate-dialog-in motion-safe:data-[state=closed]:animate-dialog-out top-1/2 left-1/2 w-[calc(100%-32px)] max-w-[343px] -translate-x-1/2 -translate-y-1/2 pb-4",
      )}
    >
      <div className="flex w-full items-center justify-end px-5 pt-4">
        <Dialog.Close
          aria-label="닫기"
          // 아래 버튼과 같이, 누르는 순간 시트가 옮겨 가지 않도록 포커스를 입력칸에 둔다.
          onMouseDown={(event) => event.preventDefault()}
          className="text-fg-neutral rounded-8 focus-visible:ring-line-focus flex size-[34px] items-center justify-center focus-visible:ring-2 focus-visible:outline-none"
        >
          <CloseIcon aria-hidden className="size-7" />
        </Dialog.Close>
      </div>
      <form onSubmit={submit} className="flex w-full flex-col gap-3">
        <div className="flex w-full flex-col gap-2">
          <div className="flex flex-col gap-1 px-4 pt-6">
            <Dialog.Title className="text-title-2 font-title text-fg-neutral">
              초대 코드 입력
            </Dialog.Title>
            <Dialog.Description className="text-body-lg font-body-normal text-fg-tertiary">
              방장에게 받은 6자리 코드를 입력해주세요!
            </Dialog.Description>
          </div>
          <div className="px-4 py-2">
            <div className="relative flex gap-2">
              {Array.from({ length: INVITE_CODE_LENGTH }, (_, index) => {
                // 입력할 칸에 커서를 둔다. 6칸이 다 차면 마지막 칸 테두리로 포커스를 보인다(조회 중은 시안대로 테두리 없음).
                const cursor = focused && !busy && index === code.length;
                const active =
                  cursor || (focused && !busy && complete && index === code.length - 1);
                return (
                  <div
                    key={index}
                    aria-hidden
                    className={cn(
                      "bg-background-primary rounded-8 flex h-[58px] min-w-0 flex-1 items-center justify-center",
                      active ? "border-line-focus border-2" : "border-line border",
                    )}
                  >
                    {cursor ? (
                      <span className="bg-fg-neutral h-[22px] w-0.5" />
                    ) : (
                      <span className="text-title-2 font-title text-fg-neutral">{code[index]}</span>
                    )}
                  </div>
                );
              })}
              <input
                ref={inputRef}
                value={input}
                onChange={(event) => {
                  const { value } = event.target;
                  // Gboard 클립보드 추천처럼 paste 이벤트 없이 6글자 이상이 한 번에 들어오면 붙여넣기와 같이 읽는다.
                  const inserted = (event.nativeEvent as InputEvent).data;
                  if (!composing.current && inserted && inserted.length >= INVITE_CODE_LENGTH) {
                    setInput(extractInviteCode(inserted));
                  } else {
                    setInput(composing.current ? value : readInviteCodeInput(value));
                  }
                  if (lookup.isError) lookup.reset();
                }}
                // 붙여넣기는 이어 붙이지 않고 붙여넣은 글에서 찾은 코드로 통째로 바꾼다(다 찬 뒤에도, 공유 문구째여도).
                onPaste={(event) => {
                  const text = event.clipboardData.getData("text");
                  if (!text || busy) return;
                  event.preventDefault();
                  setInput(extractInviteCode(text));
                  if (lookup.isError) lookup.reset();
                }}
                onCompositionStart={() => {
                  composing.current = true;
                }}
                onCompositionEnd={(event) => {
                  composing.current = false;
                  setInput(readInviteCodeInput(event.currentTarget.value));
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onSelect={keepCaretAtEnd}
                // disabled면 포커스가 빠져 키보드와 시트가 내려간다. 확인하는 동안은 읽기 전용으로만 막는다.
                readOnly={busy}
                aria-label="초대 코드"
                aria-invalid={!!errorMessage || undefined}
                aria-describedby={errorMessage ? errorId : undefined}
                // 서버 코드는 영문 대문자+숫자라 숫자 키패드(inputMode numeric)를 쓰지 않는다.
                inputMode="text"
                autoCapitalize="characters"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                // maxLength는 두지 않는다. 브라우저가 붙여넣은 값을 거르기 전에 잘라 "AB-12-CD"가 "AB12"가 되기 때문이다.
                // 글자는 칸이 그린다. iOS가 확대하지 않도록 16px로 두고 글자·커서만 숨긴다.
                className="absolute inset-0 size-full bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent"
              />
            </div>
          </div>
        </div>
        {/* 높이 88에 버튼(위아래 20). 안내 문구가 나와도 시안처럼 시트가 커지지 않는다. */}
        <div className="flex min-h-22 w-full flex-col justify-center gap-2 px-4 py-1.5">
          {footer.message && (
            <p
              id={footer.tone === "error" ? errorId : undefined}
              role={footer.tone === "error" ? "alert" : "status"}
              className={cn(
                "text-body-md font-body-normal text-center",
                footer.tone === "error" ? "text-danger" : "text-fg-tertiary",
              )}
            >
              {footer.message}
            </p>
          )}
          <Button
            type="submit"
            fullWidth
            disabled={footer.disabled}
            aria-disabled={footer.ariaDisabled || undefined}
            // 누르는 순간 입력칸 포커스가 빠지면 시트가 가운데로 옮겨 가 클릭이 빗나간다. 포커스를 입력칸에 둔다.
            onMouseDown={(event) => event.preventDefault()}
            // 시안의 활성 버튼은 브랜드색이 아니라 검정(surface-neutral-inverse)이다.
            className="bg-surface-inverse hover:bg-surface-inverse-pressed active:bg-surface-inverse-pressed"
          >
            코드로 참여하기
          </Button>
        </div>
      </form>
    </Dialog.Content>
  );
}

/**
 * 화면 키보드가 가린 높이. iOS WebView·Safari는 키보드가 올라와도 레이아웃 높이가 그대로라
 * visualViewport와의 차이만큼 시트를 올린다. Android(adjustResize)는 화면이 줄어 0이 된다.
 */
function useKeyboardInset(enabled: boolean) {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!enabled || !viewport) return;
    const update = () =>
      setInset(Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop));
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      setInset(0);
    };
  }, [enabled]);
  return inset;
}
