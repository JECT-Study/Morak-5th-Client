"use client";

import { Dialog } from "radix-ui";
import type { ReactNode } from "react";

import { Button } from "@/shared/ui/button";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: ReactNode;
  warning: string;
  confirmLabel: string;
  submitting: boolean;
  errorMessage: string | null;
  onConfirm: () => void;
  onCancel: () => void;
};

/** 되돌릴 수 없는 챌린지 작업의 확인 창. 바뀌는 내용을 먼저 보여준다. */
export default function ConfirmDialog({
  open,
  title,
  description,
  warning,
  confirmLabel,
  submitting,
  errorMessage,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && !submitting && onCancel()}>
      <Dialog.Portal>
        <Dialog.Overlay className="motion-safe:data-[state=open]:animate-fade-in motion-safe:data-[state=closed]:animate-fade-out fixed inset-0 z-40 bg-black/60" />
        <Dialog.Content className="bg-surface-primary rounded-16 motion-safe:data-[state=open]:animate-dialog-in motion-safe:data-[state=closed]:animate-dialog-out fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-32px)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 p-6 outline-none">
          <div className="flex flex-col gap-1">
            <Dialog.Title className="text-title-3 font-title text-fg-primary">{title}</Dialog.Title>
            <Dialog.Description className="text-body-md font-body-normal text-fg-secondary">
              {description}
            </Dialog.Description>
          </div>

          <p className="bg-surface-danger-subtle rounded-8 text-label-md font-label-strong text-danger p-3">
            {warning}
          </p>

          {errorMessage && (
            <p role="alert" className="text-label-md font-label-normal text-danger">
              {errorMessage}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="subtle" size="md" disabled={submitting} onClick={onCancel}>
              취소
            </Button>
            <Button size="md" disabled={submitting} onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
