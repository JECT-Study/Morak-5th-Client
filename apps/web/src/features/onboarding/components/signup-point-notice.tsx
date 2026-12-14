"use client";

import Image from "next/image";
import { AlertDialog } from "radix-ui";
import { useSyncExternalStore } from "react";

import { useMyInfo } from "@/features/auth/use-my-info";
import { Button } from "@/shared/ui/button";

import {
  dismissSignupPointNotice,
  hasSignupPointNotice,
  subscribeSignupPointNotice,
} from "../signup-point-notice";

/** 공통 내 정보의 계정에 예약된 안내만 보여 준다. */
export default function SignupPointNotice() {
  const me = useMyInfo();
  const userId = !me.isError && me.data?.onboarded ? me.data.userId : undefined;
  const pending = useSyncExternalStore(
    subscribeSignupPointNotice,
    () => hasSignupPointNotice(userId),
    () => false,
  );
  return (
    <AlertDialog.Root open={pending} onOpenChange={() => {}}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="motion-safe:data-[state=open]:animate-fade-in motion-safe:data-[state=closed]:animate-fade-out bg-surface-inverse/50 fixed inset-0 z-40" />
        <AlertDialog.Content className="bg-surface-primary rounded-20 motion-safe:data-[state=open]:animate-dialog-in motion-safe:data-[state=closed]:animate-dialog-out fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-56px)] max-w-[320px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3 outline-none">
          {/* 시안 4345:24827: 제목 묶음(위 24, 좌우 20, 간격 4) → 12 → 코인 80 */}
          <div className="flex w-full flex-col items-center gap-1 px-5 pt-6 text-center">
            <AlertDialog.Title className="text-title-2 font-title text-fg-neutral">
              모락에 온 걸 환영해요!
            </AlertDialog.Title>
            <AlertDialog.Description className="text-title-3 font-title text-fg-brand">
              +10,000P
            </AlertDialog.Description>
          </div>
          <Image src="/images/point-coin.svg" alt="" width={80} height={80} className="size-20" />
          {/* 시안에는 버튼이 없다. 닫는 방법이 정해질 때까지 기존 확인 버튼으로 닫는다. */}
          <div className="flex w-full px-4 pt-3 pb-4">
            <Button
              className="min-w-0 flex-1"
              onClick={() => {
                if (userId !== undefined) dismissSignupPointNotice(userId);
              }}
            >
              확인
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
