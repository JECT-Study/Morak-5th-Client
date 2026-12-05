"use client";

import { useSyncExternalStore } from "react";

import { useMyInfo } from "@/features/auth/use-my-info";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";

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
    <ConfirmDialog
      open={pending}
      onOpenChange={() => {}}
      title="가입 축하 포인트가 도착했어요"
      description="챌린지를 시작할 수 있도록 10,000P를 드렸어요."
      hideCancel
      onConfirm={() => {
        if (userId !== undefined) dismissSignupPointNotice(userId);
      }}
    />
  );
}
