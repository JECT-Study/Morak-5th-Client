"use client";

import { AlertDialog, Dialog } from "radix-ui";
import { useParams } from "next/navigation";
import { useState } from "react";

import { ManageChallengePicker } from "@/features/challenge/components/manage-challenge-picker";
import { useChallenge } from "@/features/challenge/use-challenge";
import { countDays } from "@/features/challenge/utils";
import { ApiError } from "@/shared/api/client";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { CloseIcon, ProfileFillIcon } from "@/shared/ui/icons";
import { Skeleton } from "@/shared/ui/skeleton";
import { TextField } from "@/shared/ui/text-field";
import { Toast, useToast } from "@/shared/ui/toast";

import type { PendingJudgment } from "../types";
import { useJudgeCertification, usePendingJudgments } from "../use-judgment";

/** 거절 사유 글자 수(시안 0/30). 서버는 200자까지 받는다. */
const REJECT_REASON_MAX = 30;

const kst = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", ...options }).format(new Date(iso));

/** 제출 시각 "12월 12일 오후 8:10" */
export const formatSubmitted = (iso: string) =>
  kst(iso, { month: "long", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true });

/** 인증 날짜 "2026-12-12" → "12월 12일" */
const formatCertDate = (date: string) => {
  const [, month, day] = date.split("-").map(Number);
  return `${month}월 ${day}일`;
};

/** 챌린지 시작일부터 센 인증 일차(1부터). */
export const certificationDay = (startDate: string, certDate: string) =>
  countDays(startDate, certDate);

/** 판정 실패 문구. 이미 판정됨·마감 지남(409), 권한 없음(403), 사유 오류(400)는 서버 문구를 보인다. */
const judgeErrorText = (error: Error) => {
  if (error instanceof ApiError && [400, 403, 409].includes(error.status) && error.message) {
    return error.message;
  }
  return "처리하지 못했어요. 다시 시도해 주세요.";
};

/**
 * 인증 관리(방장·부방장 인증 판정, 위키 5.10). Figma 인증관리 `7255:36950`, 거절 모달 `7241:26501`,
 * 토스트 `7342:30598`, 사진 확대 `7132:31442`.
 * - 위 챌린지 카드로 내가 판정하는 다른 진행 중 챌린지로 바꿀 수 있다.
 * - 승인은 바로 보내고 토스트로 알린다. 거절은 모달에서 사유(필수, 30자)를 받는다.
 * - 처리한 인증은 목록에서 빠진다. 마감(다음 날 12:00)이 지나면 서버가 자동 승인한다.
 * - 시안의 "처리완료" 탭은 서버에 판정 완료 목록이 없어 보류한다(be-handoff).
 * - 포인트를 건 공개 챌린지는 운영진이 판정해서 이 화면에서는 판정할 게 없다.
 */
export default function JudgmentScreen() {
  const { id } = useParams<{ id: string }>();
  const challenge = useChallenge(id);
  const pending = usePendingJudgments(id);
  const judge = useJudgeCertification(id);
  const toast = useToast();
  const [rejecting, setRejecting] = useState<PendingJudgment | null>(null);
  const [reason, setReason] = useState("");

  const reviewedByStaff =
    challenge.data !== undefined &&
    challenge.data.pointAmount > 0 &&
    challenge.data.visibility === "PUBLIC";

  const onJudgeError = (error: Error) => {
    // 이미 판정됐거나 마감이 지났으면 목록을 서버 상태로 맞춘다.
    if (error instanceof ApiError && error.status === 409) void pending.refetch();
  };

  const approve = (item: PendingJudgment) => {
    judge.mutate(
      { certificationId: item.certificationId, decision: "approve" },
      {
        onSuccess: () => toast.show(`${item.nickname ?? "팀원"}님의 인증이 승인 됐습니다.`),
        onError: onJudgeError,
      },
    );
  };

  const closeReject = () => {
    setRejecting(null);
    judge.reset();
  };

  const reject = () => {
    if (!rejecting) return;
    const target = rejecting;
    judge.mutate(
      { certificationId: target.certificationId, decision: "reject", reason: reason.trim() },
      {
        onSuccess: () => {
          setRejecting(null);
          setReason("");
          toast.show(`${target.nickname ?? "팀원"}님의 인증이 거절 됐습니다.`);
        },
        onError: onJudgeError,
      },
    );
  };

  const picker = (
    <ManageChallengePicker
      challengeId={id}
      current={challenge.data}
      detail={pending.data ? `승인 대기 ${pending.data.length}건` : undefined}
      roles={["HOST", "DEPUTY"]}
      statuses={["IN_PROGRESS", "FINALIZING"]}
      hrefFor={(next) => `/challenges/${next}/manage/certifications`}
      onRetry={challenge.isError ? () => void challenge.refetch() : undefined}
    />
  );

  if (pending.isPending || challenge.isPending) {
    return (
      <main aria-busy="true" aria-label="불러오는 중" className="flex flex-col gap-4">
        <div className="bg-background-secondary px-4 py-3">
          <Skeleton className="rounded-16 h-[94px]" />
        </div>
        <div className="px-4">
          <Skeleton className="rounded-16 h-80" />
        </div>
      </main>
    );
  }

  if (pending.error) {
    const forbidden = pending.error instanceof ApiError && pending.error.status === 403;
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="text-body-md font-body-normal text-fg-tertiary">
          {forbidden ? "참여 중인 챌린지에서만 볼 수 있어요." : "정보를 불러오지 못했어요."}
        </p>
        {!forbidden && (
          <Button variant="outline" size="md" onClick={() => pending.refetch()}>
            다시 시도
          </Button>
        )}
      </main>
    );
  }

  const items = pending.data;
  const startDate = challenge.data?.startDate;
  // 목록 안 카드의 판정 실패만 카드에 보인다(거절 모달에서 난 실패는 모달에 보인다).
  const cardErrorId = judge.isError && !rejecting ? judge.variables?.certificationId : undefined;

  return (
    <main className="flex flex-1 flex-col">
      {picker}

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 px-4 py-16 text-center break-keep">
          <p className="text-title-0 font-title text-fg-primary">
            {reviewedByStaff ? "운영진이 판정하는 챌린지예요" : "승인할 인증이 없어요!"}
          </p>
          <p className="text-body-sm font-body-normal text-fg-tertiary">
            {reviewedByStaff
              ? "포인트를 건 공개 챌린지는 운영진이 인증을 판정해요."
              : "팀원이 인증을 올리면 여기서 확인할 수 있어요."}
          </p>
        </div>
      ) : (
        <>
          <p className="text-body-xs font-body-normal text-fg-tertiary px-4 pt-4 break-keep">
            판정하지 않으면 다음 날 12시에 자동으로 승인돼요.
          </p>
          <ul aria-label="승인 대기 인증" className="flex flex-col gap-4 px-4 pt-3 pb-6">
            {items.map((item) => (
              <li key={item.certificationId}>
                <JudgmentCard
                  item={item}
                  day={startDate ? certificationDay(startDate, item.certDate) : null}
                  busy={judge.isPending}
                  error={
                    cardErrorId === item.certificationId && judge.error
                      ? judgeErrorText(judge.error)
                      : null
                  }
                  onApprove={() => approve(item)}
                  onReject={() => {
                    judge.reset();
                    setReason("");
                    setRejecting(item);
                  }}
                />
              </li>
            ))}
          </ul>
        </>
      )}

      <AlertDialog.Root
        open={rejecting !== null}
        onOpenChange={(open) => !open && !judge.isPending && closeReject()}
      >
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="motion-safe:data-[state=open]:animate-fade-in motion-safe:data-[state=closed]:animate-fade-out fixed inset-0 z-40 bg-black/60" />
          <AlertDialog.Content className="bg-background-primary rounded-20 motion-safe:data-[state=open]:animate-dialog-in motion-safe:data-[state=closed]:animate-dialog-out fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-32px)] max-w-[320px] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 outline-none">
            <div className="flex flex-col gap-4 px-5 pt-8">
              <div className="flex flex-col gap-1">
                <AlertDialog.Title className="text-title-2 font-title text-fg-primary">
                  인증을 거절할까요?
                </AlertDialog.Title>
                <AlertDialog.Description className="text-body-sm font-body-normal text-fg-tertiary break-keep">
                  {rejecting &&
                    [
                      challenge.data?.title,
                      `${rejecting.nickname ?? "팀원"}님`,
                      `${formatCertDate(rejecting.certDate)} 인증`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                </AlertDialog.Description>
              </div>
              <TextField disabled={judge.isPending} required>
                <TextField.Textarea
                  aria-label="거절 사유"
                  rows={4}
                  counter
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  maxLength={REJECT_REASON_MAX}
                  placeholder="거절 사유를 입력해주세요(필수)"
                />
              </TextField>
              {judge.isError && rejecting && (
                <p role="alert" className="text-label-sm font-label-normal text-danger">
                  {judgeErrorText(judge.error)}
                </p>
              )}
            </div>
            <div className="flex gap-2 p-4">
              <AlertDialog.Cancel asChild>
                <Button variant="neutral" className="min-w-0 flex-1" disabled={judge.isPending}>
                  취소
                </Button>
              </AlertDialog.Cancel>
              <Button
                className="min-w-0 flex-1"
                disabled={judge.isPending || reason.trim().length === 0}
                onClick={reject}
              >
                {judge.isPending ? "거절하는 중" : "거절 확정"}
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>

      <Toast message={toast.message} />
    </main>
  );
}

function JudgmentCard({
  item,
  day,
  busy,
  error,
  onApprove,
  onReject,
}: {
  item: PendingJudgment;
  day: number | null;
  busy: boolean;
  error: string | null;
  onApprove: () => void;
  onReject: () => void;
}) {
  const name = item.nickname ?? "알 수 없음";
  return (
    <article className="border-line-subtle rounded-16 bg-surface-primary flex flex-col gap-4 border p-4">
      <header className="flex items-start gap-2">
        <span className="bg-surface-tertiary text-icon-sub rounded-12 relative flex size-9 shrink-0 items-center justify-center overflow-hidden">
          {item.profileImageUrl ? (
            // 프로필 사진 저장소 주소라 최적화하지 않는다
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.profileImageUrl} alt="" className="size-full object-cover" />
          ) : (
            <ProfileFillIcon aria-hidden className="size-5" />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-title-0 font-title text-fg-primary truncate">{name}</span>
          <span className="text-body-xs font-body-normal text-fg-secondary">
            {formatSubmitted(item.submittedAt)} 제출
          </span>
        </span>
        {day !== null && day > 0 && (
          <Badge
            variant="neutral"
            className="bg-surface-secondary text-fg-primary rounded-max px-3"
          >
            {day}일차 인증
          </Badge>
        )}
      </header>
      {item.imageUrl ? (
        <Dialog.Root>
          <Dialog.Trigger
            aria-label={`${name}의 인증 사진 크게 보기`}
            className="rounded-12 bg-surface-secondary focus-visible:ring-line-focus block h-[164px] w-full cursor-zoom-in overflow-hidden focus-visible:ring-2 focus-visible:outline-none"
          >
            {/* 300초짜리 서명 주소라 최적화하지 않는다 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageUrl}
              alt={`${name}의 인증 사진`}
              loading="lazy"
              className="size-full object-cover"
            />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="bg-static-black fixed inset-0 z-40" />
            <Dialog.Content className="fixed inset-0 z-50 flex items-center justify-center outline-none">
              <Dialog.Title className="sr-only">{`${name}의 인증 사진`}</Dialog.Title>
              <Dialog.Description className="sr-only">닫기를 눌러 돌아가세요.</Dialog.Description>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.imageUrl}
                alt={`${name}의 인증 사진 원본`}
                className="max-h-full w-full object-contain"
              />
              <Dialog.Close
                aria-label="닫기"
                className="text-icon-inverse absolute left-1 flex size-12 items-center justify-center"
                style={{ top: "var(--safe-area-top)" }}
              >
                <CloseIcon aria-hidden className="size-7" />
              </Dialog.Close>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      ) : (
        <div className="rounded-12 bg-surface-secondary text-fg-tertiary text-body-sm font-body-normal flex h-[164px] w-full items-center justify-center">
          사진을 불러오지 못했어요
        </div>
      )}
      {error && (
        <p role="alert" className="text-label-sm font-label-normal text-danger">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="neutral" size="md" disabled={busy} onClick={onReject}>
          거절하기
        </Button>
        <Button size="md" disabled={busy} onClick={onApprove}>
          승인하기
        </Button>
      </div>
    </article>
  );
}
