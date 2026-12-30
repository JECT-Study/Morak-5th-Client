"use client";

import { AlertDialog } from "radix-ui";

import { Button } from "@/shared/ui/button";
import { Modal, ModalBody, ModalDescription, ModalFooter, ModalTitle } from "@/shared/ui/modal";

type LeaveConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 줄바꿈(\n)을 그대로 보인다. */
  title: string;
  /** 없으면 제목만 가운데 정렬로 보인다(시안 5051:42052). */
  description?: string;
  stayLabel: string;
  onLeave: () => void;
};

/**
 * 작성·수정 도중 나가기 확인(Figma "Modal/" 만들기 4970:25382, 정보 수정 5051:42052).
 * 왼쪽 회색 [나가기], 오른쪽 주황 [stayLabel]. 바깥을 눌러도 닫히지 않아 둘 중 하나를 고르게 한다.
 * 열리면 머무는 쪽 버튼에 포커스가 가고, Esc도 머무는 쪽과 같다.
 */
export default function LeaveConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  stayLabel,
  onLeave,
}: LeaveConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      {...(!description && { "aria-describedby": undefined })}
    >
      <ModalBody className={description ? undefined : "text-center"}>
        <ModalTitle className="whitespace-pre-line">{title}</ModalTitle>
        {description && <ModalDescription>{description}</ModalDescription>}
      </ModalBody>
      <ModalFooter>
        <Button variant="neutral" onClick={onLeave}>
          나가기
        </Button>
        <AlertDialog.Cancel asChild>
          <Button>{stayLabel}</Button>
        </AlertDialog.Cancel>
      </ModalFooter>
    </Modal>
  );
}
