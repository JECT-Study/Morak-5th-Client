"use client";

import { AlertDialog } from "radix-ui";
import { useRef, type ComponentProps } from "react";

import { Button } from "@/shared/ui/button";
import { Modal, ModalBody, ModalDescription, ModalFooter, ModalTitle } from "@/shared/ui/modal";

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 줄바꿈(\n)을 그대로 보인다. */
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** 취소 없이 확인 버튼 하나만 표시한다. */
  hideCancel?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
  /** 확인 처리 중이면 두 버튼을 막는다 */
  pending?: boolean;
  onCloseAutoFocus?: ComponentProps<typeof AlertDialog.Content>["onCloseAutoFocus"];
};

/**
 * 가운데에 뜨는 확인 모달. radix AlertDialog라 포커스 가두기·Esc 닫기를 하고,
 * 바깥을 눌러도 닫히지 않아 사용자가 두 버튼 중 하나를 꼭 고르게 한다.
 * 모양은 Figma "Modal/"(3550:17790 · 3030:20504)을 따르고 공통 틀 Modal을 쓴다.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "확인",
  cancelLabel = "취소",
  hideCancel = false,
  onConfirm,
  onCancel,
  pending = false,
  onCloseAutoFocus,
}: ConfirmDialogProps) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      // 설명이 없는 팝업은 없는 설명을 가리키지 않게 한다.
      {...(!description && { "aria-describedby": undefined })}
      onOpenAutoFocus={
        hideCancel
          ? (event) => {
              event.preventDefault();
              confirmRef.current?.focus();
            }
          : undefined
      }
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <ModalBody className="text-center">
        <ModalTitle className="whitespace-pre-line">{title}</ModalTitle>
        {description && <ModalDescription>{description}</ModalDescription>}
      </ModalBody>
      <ModalFooter>
        {!hideCancel && (
          <AlertDialog.Cancel asChild>
            <Button variant="neutral" disabled={pending} onClick={onCancel}>
              {cancelLabel}
            </Button>
          </AlertDialog.Cancel>
        )}
        {/* Action은 누르면 바로 닫히므로, 확인 처리(권한 팝업 등)를 기다리도록 일반 버튼으로 둔다 */}
        <Button ref={confirmRef} disabled={pending} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
