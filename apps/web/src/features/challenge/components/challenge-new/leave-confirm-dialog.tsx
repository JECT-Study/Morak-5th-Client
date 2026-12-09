"use client";

import { AlertDialog } from "radix-ui";

import { Button } from "@/shared/ui/button";

type LeaveConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLeave: () => void;
};

/**
 * 만들기 도중 나가기 확인(Figma "Modal/" 4970:25382 · 4838:37864).
 * 폭 320·모서리 20, 왼쪽 정렬 제목 20·설명 16, 아래 [나가기][계속 작성].
 * 바깥을 눌러도 닫히지 않아 둘 중 하나를 고르게 한다. Esc는 "계속 작성"과 같다.
 */
export default function LeaveConfirmDialog({
  open,
  onOpenChange,
  onLeave,
}: LeaveConfirmDialogProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="bg-surface-inverse/30 motion-safe:data-[state=open]:animate-fade-in motion-safe:data-[state=closed]:animate-fade-out fixed inset-0 z-40" />
        <AlertDialog.Content className="bg-surface-primary rounded-20 motion-safe:data-[state=open]:animate-dialog-in motion-safe:data-[state=closed]:animate-dialog-out fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-32px)] max-w-[320px] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 outline-none">
          <div className="flex flex-col gap-2 px-5 pt-8">
            <AlertDialog.Title className="text-title-2 font-title text-fg-neutral">
              작성중인 내용이 사라져요
            </AlertDialog.Title>
            <AlertDialog.Description className="text-body-lg font-body-normal text-fg-tertiary">
              지금 나가면 입력한 내용이 저장되지 않아요.
            </AlertDialog.Description>
          </div>
          <div className="flex gap-2 p-4">
            <Button variant="neutral" className="min-w-0 flex-1" onClick={onLeave}>
              나가기
            </Button>
            <AlertDialog.Cancel asChild>
              <Button className="min-w-0 flex-1">계속 작성</Button>
            </AlertDialog.Cancel>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
