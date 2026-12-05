"use client";

import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

import type { MyUserInfo } from "@/features/auth/types";
import { useMyInfo } from "@/features/auth/use-my-info";
import { request } from "@/shared/api/client";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";

import {
  dismissSignupPointNotice,
  hasSignupPointNotice,
  subscribeSignupPointNotice,
} from "../signup-point-notice";

/** 홈에 도착할 때 계정을 다시 확인한 뒤 그 계정에 예약된 안내만 보여 준다. */
export default function SignupPointNotice() {
  const me = useMyInfo();
  const identity = useQuery({
    queryKey: ["signup-point-notice", "identity"],
    queryFn: () => request<MyUserInfo>("/api/users/me"),
    staleTime: 0,
    refetchOnMount: "always",
  });
  const userId =
    identity.isFetchedAfterMount &&
    !identity.isFetching &&
    !identity.isError &&
    identity.data?.onboarded &&
    identity.data.userId === me.data?.userId
      ? identity.data.userId
      : undefined;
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
