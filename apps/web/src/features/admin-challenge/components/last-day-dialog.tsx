"use client";

import { Dialog } from "radix-ui";

import { Button } from "@/shared/ui/button";

import type { AdminChallenge } from "../types";

type LastDayDialogProps = {
  /** null이면 닫혀 있다. */
  challenge: AdminChallenge | null;
  submitting: boolean;
  errorMessage: string | null;
  onConfirm: () => void;
  onCancel: () => void;
};

const shiftText = (shiftDays: number) =>
  shiftDays < 0 ? `${-shiftDays}일 앞당겨요` : `${shiftDays}일 뒤로 옮겨요`;

/** 마지막 날로 옮기기 확인 창. 되돌릴 수 없는 작업이라 바뀌는 내용을 먼저 보여준다. */
export default function LastDayDialog({
  challenge,
  submitting,
  errorMessage,
  onConfirm,
  onCancel,
}: LastDayDialogProps) {
  return (
    <Dialog.Root
      open={challenge !== null}
      onOpenChange={(next) => !next && !submitting && onCancel()}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="motion-safe:data-[state=open]:animate-fade-in motion-safe:data-[state=closed]:animate-fade-out fixed inset-0 z-40 bg-black/60" />
        <Dialog.Content className="bg-surface-primary rounded-16 motion-safe:data-[state=open]:animate-dialog-in motion-safe:data-[state=closed]:animate-dialog-out fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-32px)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 p-6 outline-none">
          <div className="flex flex-col gap-1">
            <Dialog.Title className="text-title-3 font-title text-fg-primary">
              챌린지를 마지막 날로 옮길까요?
            </Dialog.Title>
            <Dialog.Description className="text-body-md font-body-normal text-fg-secondary">
              {challenge?.title}의 기간 길이는 그대로 두고, 오늘이 마지막 날이 되도록
              시작일·종료일을 {challenge && shiftText(challenge.shiftDays)}. 기존 인증도 같이 옮기며
              원래 날짜로 되돌릴 수 없어요.
            </Dialog.Description>
          </div>

          <p className="bg-surface-danger-subtle rounded-8 text-label-md font-label-strong text-danger p-3">
            인증이 없는 지난 날은 참여 중인 사람의 성공으로 채워요. 달성률·포인트 정산·메달에도
            성공으로 반영돼요.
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
              마지막 날로 옮기기
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
