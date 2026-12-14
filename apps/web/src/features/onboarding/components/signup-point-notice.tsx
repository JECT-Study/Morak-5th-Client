"use client";

import Image from "next/image";
import { Dialog } from "radix-ui";
import { useEffect, useSyncExternalStore } from "react";

import { useMyInfo } from "@/features/auth/use-my-info";

import {
  dismissSignupPointNotice,
  hasSignupPointNotice,
  subscribeSignupPointNotice,
} from "../signup-point-notice";

/** 시안 프로토타입(AFTER_DELAY 2s → CLOSE_OVERLAY)대로 열리고 2초 뒤 닫는다. */
const AUTO_CLOSE_MS = 2000;

/** 공통 내 정보의 계정에 예약된 안내만 보여 준다. */
export default function SignupPointNotice() {
  const me = useMyInfo();
  const userId = !me.isError && me.data?.onboarded ? me.data.userId : undefined;
  const pending = useSyncExternalStore(
    subscribeSignupPointNotice,
    () => hasSignupPointNotice(userId),
    () => false,
  );

  useEffect(() => {
    if (!pending || userId === undefined) return;
    const timer = setTimeout(() => dismissSignupPointNotice(userId), AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [pending, userId]);

  return (
    <Dialog.Root
      open={pending}
      onOpenChange={(open) => {
        // 2초 전에 바깥(딤)을 누르거나 Esc를 눌러도 같은 방식으로 닫는다.
        if (!open && userId !== undefined) dismissSignupPointNotice(userId);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="motion-safe:data-[state=open]:animate-fade-in motion-safe:data-[state=closed]:animate-fade-out bg-surface-inverse/50 fixed inset-0 z-40" />
        <Dialog.Content className="bg-surface-primary rounded-20 motion-safe:data-[state=open]:animate-dialog-in motion-safe:data-[state=closed]:animate-dialog-out fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-56px)] max-w-[320px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3 outline-none">
          {/* 시안 4345:24827: 제목 묶음(위 24, 좌우 20, 간격 4) → 12 → 코인 80 → 아래 24 */}
          <div className="flex w-full flex-col items-center gap-1 px-5 pt-6 text-center">
            <Dialog.Title className="text-title-2 font-title text-fg-neutral">
              모락에 온 걸 환영해요!
            </Dialog.Title>
            <Dialog.Description className="text-title-3 font-title text-fg-brand">
              +10,000P
            </Dialog.Description>
          </div>
          <div className="pb-6">
            <Image src="/images/point-coin.svg" alt="" width={80} height={80} className="size-20" />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
