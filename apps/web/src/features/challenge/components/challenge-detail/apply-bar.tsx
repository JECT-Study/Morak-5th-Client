"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { AdRewardFlow } from "@/features/ad/components/ad-reward-flow";
import { useMyInfo } from "@/features/auth/use-my-info";
import { formatPoint } from "@/features/point/format";
import { usePointLedger } from "@/features/point/use-point-ledger";
import { ApiError } from "@/shared/api/client";
import BottomSheet from "@/shared/ui/bottom-sheet";
import { Button } from "@/shared/ui/button";
import { CloseIcon } from "@/shared/ui/icons";
import FormTextarea from "@/shared/ui/form-textarea";

import type { ChallengeView } from "../../types";
import { getInviteCode } from "../../invite-code";
import { useApplyChallenge } from "../../use-apply-challenge";

/** 지원서(각오 한마디) 최대 글자 수. 백엔드 ApplyRequest @Size(max = 200) */
const MESSAGE_MAX = 200;

const applyErrorMessage = (error: Error) => {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "PARTICIPATION_ALREADY_APPLIED":
        return "이미 신청했거나 참여 중인 챌린지예요.";
      case "PARTICIPATION_CHALLENGE_FULL":
        return "정원이 가득 차서 신청할 수 없어요.";
      case "PARTICIPATION_CHALLENGE_NOT_RECRUITING":
        return "지금은 모집 중이 아니에요.";
      case "PARTICIPATION_PARTICIPATION_LIMIT_EXCEEDED":
        return "참여할 수 있는 챌린지 수를 넘었어요.";
      case "POINT_002":
        return "포인트가 부족해요.";
    }
  }
  return "신청하지 못했어요. 다시 시도해 주세요.";
};

/**
 * 챌린지 상세 하단 버튼(위키 4.2). Figma "챌린지 상세 (진행중 x)"의 "참여 신청하기".
 * - 신청할 수 있으면 "참여 신청하기" → 지원서 시트
 * - 승인 대기 중이면 비활성 "승인 대기 중"
 * - 로그인하지 않았으면 누를 때 로그인으로 보낸다
 * 참여가 확정됐거나 신청할 수 없는 상태면 버튼을 그리지 않는다.
 */
export default function ApplyBar({ challenge }: { challenge: ChallengeView }) {
  const router = useRouter();
  const { data: me, isPending: meLoading } = useMyInfo();
  const [open, setOpen] = useState(false);

  const status = challenge.myParticipationStatus;
  const recruiting = challenge.status === "RECRUITING" || challenge.status === "START_HELD";

  let button: { label: string; disabled: boolean; onClick?: () => void } | null = null;
  if (status === "PENDING") {
    button = { label: "승인 대기 중", disabled: true };
  } else if (challenge.canApply) {
    button = { label: "참여 신청하기", disabled: false, onClick: () => setOpen(true) };
  } else if (!me && !meLoading && recruiting && status === null) {
    button = { label: "참여 신청하기", disabled: false, onClick: () => router.push("/login") };
  }
  if (!button) return null;

  return (
    <>
      <div className="bg-background-primary sticky bottom-0 mt-auto px-4 pt-2 pb-[calc(var(--safe-area-bottom)+8px)]">
        <Button size="lg" fullWidth disabled={button.disabled} onClick={button.onClick}>
          {button.label}
        </Button>
      </div>
      {challenge.canApply && (
        <ApplySheet open={open} onOpenChange={setOpen} challenge={challenge} />
      )}
    </>
  );
}

type ApplySheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  challenge: ChallengeView;
};

/**
 * 지원서 시트. 각오 한마디(선택)를 적고 신청한다. 포인트 챌린지는 신청과 함께 포인트를 건다(위키 5.4).
 * TODO: 지원서 시안이 나오면 맞춘다. 잔액 부족 시 광고·출석 안내 화면도 이어 붙인다.
 */
function ApplySheet({ open, onOpenChange, challenge }: ApplySheetProps) {
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  const apply = useApplyChallenge(String(challenge.id));
  const usesPoint = challenge.pointAmount > 0;
  const { data: ledger, isError: ledgerError, refetch: refetchLedger } = usePointLedger();
  const balance = ledger?.pages[0]?.balance;
  const short = usesPoint && balance !== undefined && balance < challenge.pointAmount;

  const submit = () => {
    const trimmed = message.trim();
    // 초대 코드로 들어왔으면 함께 보낸다(비공개 챌린지는 코드가 있어야 신청된다).
    const inviteCode = getInviteCode(String(challenge.id));
    apply.mutate(
      { ...(trimmed && { message: trimmed }), ...(inviteCode && { inviteCode }) },
      {
        onSuccess: () => {
          setConfirm(false);
          onOpenChange(false);
        },
        onError: (error) => {
          if (error instanceof ApiError && error.code === "POINT_002") void refetchLedger();
        },
      },
    );
  };

  if (confirm && usesPoint)
    return (
      <BottomSheet
        open={open}
        onOpenChange={(next) => {
          if (!apply.isPending) {
            onOpenChange(next);
            if (!next) setConfirm(false);
          }
        }}
        title="참여 확인"
        action={
          <button
            type="button"
            aria-label="닫기"
            onClick={() => {
              setConfirm(false);
              onOpenChange(false);
            }}
          >
            <CloseIcon />
          </button>
        }
        footer={
          <div className="flex flex-col gap-2">
            <AdRewardFlow
              unavailable={
                short ? (
                  <p className="text-body-sm text-fg-tertiary">
                    출석으로도 포인트를 받을 수 있어요.
                  </p>
                ) : null
              }
            >
              {(show, { pending, label, ariaLabel, exhausted, hint }) =>
                short ? (
                  <>
                    <Button
                      fullWidth
                      disabled={pending || exhausted}
                      aria-label={ariaLabel}
                      onClick={show}
                    >
                      {label}
                    </Button>
                    {exhausted && <p className="text-body-sm text-fg-tertiary">{hint}</p>}
                  </>
                ) : null
              }
            </AdRewardFlow>
            <Button
              fullWidth
              variant={short ? "neutral" : "primary"}
              disabled={apply.isPending || balance === undefined || short}
              onClick={submit}
            >
              {short
                ? "포인트 걸고 지원하기"
                : `${formatPoint(challenge.pointAmount)} 걸고 지원하기`}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col py-3">
          <div className="flex h-12 items-center justify-between">
            <span className="text-body-lg text-fg-neutral">걸어야 할 포인트</span>
            <strong className="text-title-0 font-title text-fg-secondary">
              {formatPoint(challenge.pointAmount)}
            </strong>
          </div>
          <div className="flex h-12 items-center justify-between">
            <span className="text-body-lg text-fg-neutral">내 포인트</span>
            <strong className="text-title-0 font-title text-fg-secondary">
              {balance === undefined ? "확인 중" : formatPoint(balance)}
            </strong>
          </div>
          <div className="flex h-12 items-center justify-between">
            <strong className="text-title-1 font-title text-fg-neutral">
              {short ? "부족" : "지원 후 잔액"}
            </strong>
            <strong className="text-title-3 font-title text-fg-brand">
              {balance === undefined ? "-" : formatPoint(Math.abs(balance - challenge.pointAmount))}
            </strong>
          </div>
        </div>
        {apply.isError && (
          <p role="alert" className="text-label-sm text-danger">
            {applyErrorMessage(apply.error)}
          </p>
        )}
        {ledgerError && balance === undefined && (
          <button
            type="button"
            className="text-body-sm text-fg-secondary underline"
            onClick={() => void refetchLedger()}
          >
            포인트를 불러오지 못했어요. 다시 시도하기
          </button>
        )}
      </BottomSheet>
    );

  return (
    <BottomSheet
      open={open}
      onOpenChange={(next) => !apply.isPending && onOpenChange(next)}
      title="참여 신청"
    >
      <FormTextarea
        label="각오 한마디"
        placeholder="방장에게 전할 한마디를 적어 주세요. (선택)"
        maxLength={MESSAGE_MAX}
        rows={3}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
      />

      {apply.isError && (
        <p role="alert" className="text-label-sm text-danger">
          {applyErrorMessage(apply.error)}
        </p>
      )}

      <Button
        fullWidth
        disabled={apply.isPending}
        onClick={usesPoint ? () => setConfirm(true) : submit}
      >
        {usesPoint ? "다음" : "신청하기"}
      </Button>
    </BottomSheet>
  );
}
