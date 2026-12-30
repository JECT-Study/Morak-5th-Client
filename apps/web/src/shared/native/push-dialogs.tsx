"use client";

import { AlertDialog } from "radix-ui";
import type { ReactNode } from "react";

import { Button } from "@/shared/ui/button";
import { Separator } from "@/shared/ui/separator";

type PushDialogProps = {
  open: boolean;
  /** "나중에" 또는 Esc */
  onLater: () => void;
  onConfirm: () => void;
};

/** 권한을 묻기 전 안내(Figma "Modal/" 4972:23362, 320×274). */
export function PushPromptDialog(props: PushDialogProps) {
  return (
    <PushDialog {...props} title="푸시 알림을 받아볼까요?" confirmLabel="알림받기">
      <p className="text-body-lg">
        인증 마감·판정·정산 결과 등을 알려드려요.
        <br />
        서비스 알림은 밤에도 올 수 있어요.
      </p>
      {/* 시안의 선은 높이를 차지하지 않는다 */}
      <Separator className="bg-line -mt-px" />
      <p className="text-body-md">
        알림 없이도 모락을 이용할 수 있어요.
        <br />
        광고 알림은 별도로 동의한 경우에만 보내요.
      </p>
    </PushDialog>
  );
}

/** 기기 알림 꺼짐 안내(Figma "Modal/" 4972:23456, 320×194). */
export function PushDeniedDialog(props: PushDialogProps) {
  return (
    <PushDialog {...props} title="기기 알림이 꺼져 있어요" confirmLabel="설정열기">
      <p className="text-body-lg">기기 설정에서 모락 알림을 허용해주세요.</p>
    </PushDialog>
  );
}

function PushDialog({
  open,
  onLater,
  onConfirm,
  title,
  confirmLabel,
  children,
}: PushDialogProps & { title: string; confirmLabel: string; children: ReactNode }) {
  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !next && onLater()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="bg-surface-inverse/50 motion-safe:data-[state=open]:animate-fade-in motion-safe:data-[state=closed]:animate-fade-out fixed inset-0 z-40" />
        <AlertDialog.Content
          tabIndex={-1}
          // 누르지 않아도 뜨는 팝업이라 "나중에"에 포커스 테두리가 보이지 않게 팝업 자체에 포커스를 둔다.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
          className="bg-surface-primary rounded-20 motion-safe:data-[state=open]:animate-dialog-in motion-safe:data-[state=closed]:animate-dialog-out fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-32px)] max-w-[320px] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 outline-none"
        >
          <div className="flex flex-col gap-2 px-5 pt-8">
            <AlertDialog.Title className="text-title-2 font-title text-fg-neutral">
              {title}
            </AlertDialog.Title>
            <AlertDialog.Description asChild>
              <div className="font-body-normal text-fg-tertiary flex flex-col gap-2">
                {children}
              </div>
            </AlertDialog.Description>
          </div>
          <div className="flex h-22 items-center gap-2 px-4">
            <AlertDialog.Cancel asChild>
              <Button variant="neutral" className="min-w-0 flex-1">
                나중에
              </Button>
            </AlertDialog.Cancel>
            <Button className="min-w-0 flex-1" onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
