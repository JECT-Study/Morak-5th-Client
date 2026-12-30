"use client";

import { AlertDialog } from "radix-ui";
import type { ReactNode } from "react";

import { Button } from "@/shared/ui/button";
import { Modal, ModalBody, ModalDescription, ModalFooter, ModalTitle } from "@/shared/ui/modal";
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
    <Modal
      open={open}
      onOpenChange={(next) => !next && onLater()}
      tabIndex={-1}
      // 누르지 않아도 뜨는 팝업이라 "나중에"에 포커스 테두리가 보이지 않게 팝업 자체에 포커스를 둔다.
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        (event.currentTarget as HTMLElement).focus();
      }}
    >
      <ModalBody>
        <ModalTitle>{title}</ModalTitle>
        <ModalDescription asChild>
          <div className="flex flex-col gap-2">{children}</div>
        </ModalDescription>
      </ModalBody>
      <ModalFooter>
        <AlertDialog.Cancel asChild>
          <Button variant="neutral">나중에</Button>
        </AlertDialog.Cancel>
        <Button onClick={onConfirm}>{confirmLabel}</Button>
      </ModalFooter>
    </Modal>
  );
}
