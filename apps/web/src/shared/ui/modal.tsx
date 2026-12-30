"use client";

import { AlertDialog } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

/**
 * 팝업 뒤 배경(Figma "dim", 검정 50%). 시트(z-50) 위에 떠도 시트까지 덮는다.
 * data-modal-overlay가 열려 있는 동안 BottomSheet는 자기 배경을 투명하게 해 두 번 어두워지지 않는다.
 */
export const modalOverlayProps = {
  "data-modal-overlay": "",
  className:
    "bg-static-black/50 motion-safe:data-[state=open]:animate-fade-in motion-safe:data-[state=closed]:animate-fade-out fixed inset-0 z-[60]",
};

/** 가운데 팝업 상자(Figma "Modal/": 폭 320, 모서리 20). 좁은 화면에서는 양옆 16을 남긴다. */
export const modalContentClassName =
  "bg-surface-primary rounded-20 motion-safe:data-[state=open]:animate-dialog-in motion-safe:data-[state=closed]:animate-dialog-out fixed top-1/2 left-1/2 z-[70] flex max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[320px] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 overflow-y-auto outline-none";

type ModalProps = ComponentProps<typeof AlertDialog.Content> & {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
};

/** 바깥을 눌러도 닫히지 않는 팝업의 공통 틀. 안에는 ModalBody와 ModalFooter를 넣는다. */
export function Modal({ open, onOpenChange, className, ...props }: ModalProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay {...modalOverlayProps} />
        <AlertDialog.Content className={cn(modalContentClassName, className)} {...props} />
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

/** 제목·설명 묶음(위 32, 좌우 20, 간격 8). */
export function ModalBody({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-2 px-5 pt-8", className)} {...props} />;
}

export function ModalTitle({ className, ...props }: ComponentProps<typeof AlertDialog.Title>) {
  return (
    <AlertDialog.Title
      className={cn("text-title-2 font-title text-fg-neutral break-keep", className)}
      {...props}
    />
  );
}

export function ModalDescription({
  className,
  ...props
}: ComponentProps<typeof AlertDialog.Description>) {
  return (
    <AlertDialog.Description
      className={cn("text-body-lg font-body-normal text-fg-tertiary break-keep", className)}
      {...props}
    />
  );
}

/** 버튼 줄(높이 88, 버튼 위아래 20). 버튼은 같은 폭으로 나눈다. */
export function ModalFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("flex gap-2 px-4 py-5 *:min-w-0 *:flex-1 *:px-2", className)} {...props} />
  );
}
