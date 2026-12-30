"use client";

import Link from "next/link";
import { useId } from "react";

import { useMyInfo } from "@/features/auth/use-my-info";
import { PushDeniedDialog } from "@/shared/native/push-dialogs";
import { usePushDeniedNotice } from "@/shared/native/use-push-prompt";
import { cn } from "@/shared/lib/utils";
import { ArrowRightIcon } from "@/shared/ui/icons";
import { Separator } from "@/shared/ui/separator";
import { Switch } from "@/shared/ui/switch";
import { Skeleton } from "@/shared/ui/skeleton";

import { useLogout, useMarketingAgreement } from "../use-account";

const ROW =
  "flex h-13 w-full items-center justify-between gap-3 text-body-lg font-body-strong text-fg-neutral";

/**
 * 설정 화면 목록(Figma "설정" 3982:23269). 행 52px, 두 묶음 간격 24px, 선은 높이를 차지하지 않는다.
 * 시안의 알림 설정, 개인정보·동의 관리는 서버 API와 문구가 정해지면 넣는다.
 * 그 전까지 광고 수신 동의 스위치를 맨 위에 둔다.
 */
export default function SettingsMenu() {
  const marketingId = useId();
  const { data: me, isPending: isMeLoading } = useMyInfo();
  const marketing = useMarketingAgreement();
  const { logout, isPending: isLoggingOut, errorMessage: logoutError } = useLogout();
  // 기기 알림이 꺼져 있으면 설정에 들어왔을 때 한 번만 안내한다.
  const pushDenied = usePushDeniedNotice();

  return (
    <main className="flex flex-1 flex-col gap-6 px-4 py-4">
      <section aria-label="알림·약관">
        <div className={ROW}>
          <label htmlFor={marketingId} className="flex-1">
            이벤트·혜택 알림 받기
          </label>
          <Link
            href="/terms/marketing-push"
            aria-label="이벤트·혜택 알림 받기 보기"
            className="text-body-md font-body-normal text-fg-tertiary shrink-0 py-3"
          >
            보기
          </Link>
          {isMeLoading ? (
            <Skeleton className="rounded-max h-6 w-10" />
          ) : (
            <Switch
              id={marketingId}
              checked={me?.marketingAgreed ?? false}
              disabled={!me || marketing.isPending}
              onCheckedChange={(checked) => marketing.update(checked)}
            />
          )}
        </div>
        {marketing.errorMessage && (
          <p role="alert" className="text-label-sm text-danger pb-2">
            {marketing.errorMessage}
          </p>
        )}
        <Separator className="-mt-px" />
        <Link href="/terms/service" className={ROW}>
          이용약관
          <ArrowRightIcon aria-hidden className="text-icon-default size-4" />
        </Link>
        <Separator className="-mt-px" />
        <Link href="/terms/privacy-policy" className={ROW}>
          개인정보처리방침
          <ArrowRightIcon aria-hidden className="text-icon-default size-4" />
        </Link>
        <Separator className="-mt-px" />
        <Link href="/terms/profile-intro" className={ROW}>
          한 줄 소개 및 관련 링크 정보 처리 안내
          <ArrowRightIcon aria-hidden className="text-icon-default size-4" />
        </Link>
        <Separator className="-mt-px" />
        <Link href="/terms/profile-photo" className={ROW}>
          프로필 사진 처리 안내
          <ArrowRightIcon aria-hidden className="text-icon-default size-4" />
        </Link>
      </section>

      <section aria-label="계정">
        <button type="button" className={ROW} onClick={logout} disabled={isLoggingOut}>
          로그아웃
        </button>
        {logoutError && (
          <p role="alert" className="text-label-sm text-danger pb-2">
            {logoutError}
          </p>
        )}
        <Separator className="-mt-px" />
        <Link href="/settings/withdrawal" className={cn(ROW, "text-fg-tertiary")}>
          회원 탈퇴
          <ArrowRightIcon aria-hidden className="text-icon-sub size-4" />
        </Link>
      </section>

      <PushDeniedDialog
        open={pushDenied.needed}
        onLater={pushDenied.later}
        onConfirm={pushDenied.openSettings}
      />
    </main>
  );
}
