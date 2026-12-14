"use client";

import { Dialog } from "radix-ui";

import { formatCertDate } from "@/features/admin-review/utils";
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

/** 마지막 날로 되돌리기 확인 창. 되돌릴 수 없는 작업이라 바뀌는 내용을 먼저 보여준다. */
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
              오늘을 마지막 날로 바꿀까요?
            </Dialog.Title>
            <Dialog.Description className="text-body-md font-body-normal text-fg-secondary">
              {challenge?.title}의 종료일({challenge && formatCertDate(challenge.endDate)})이 오늘로
              바뀌고 진행 중이 돼요. 시작일은 그대로이고, 이전 종료일로 자동 복구되지 않아요.
            </Dialog.Description>
          </div>

          <ul className="bg-surface-secondary rounded-8 text-label-md font-label-normal text-fg-secondary flex list-disc flex-col gap-1 py-3 pr-3 pl-7">
            <li>기간이 바뀌면 퇴장 기준 실패 횟수도 새 기간으로 계산돼요.</li>
            <li>내일부터 결과 확정·정산 대상이 돼요.</li>
          </ul>

          {challenge !== null && challenge.missedDays > 0 && (
            <p className="bg-surface-danger-subtle rounded-8 text-label-md font-label-strong text-danger p-3">
              종료일이 지난 {challenge.missedDays}일이 인증 의무일에 포함돼요. 그날 인증이 없는
              참가자는 실패 처리돼 퇴장될 수 있어요.
            </p>
          )}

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
              마지막 날로 바꾸기
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
