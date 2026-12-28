import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { ProfileFillIcon } from "@/shared/ui/icons";

import { formatAppliedAt } from "../format";
import type { ParticipationRequest } from "../types";

type CardProps = { request: ParticipationRequest; children?: ReactNode; aside?: ReactNode };

/**
 * 신청 카드 공통 틀(Figma "User Message" `7132:30515`): 36px 프로필 → 닉네임·신청 시각(+ 오른쪽 배지)
 * → 각오 한마디 → (아래 버튼).
 */
function CardFrame({ request: { applicant, appliedAt, message }, children, aside }: CardProps) {
  return (
    <li className="border-line-subtle rounded-16 bg-surface-primary flex flex-col gap-4 border p-4">
      <div className="flex items-start gap-2">
        <span className="bg-surface-tertiary text-icon-sub rounded-12 flex size-9 shrink-0 items-center justify-center overflow-hidden">
          {applicant.profileImageUrl ? (
            // 프로필 사진 저장소 주소라 최적화하지 않는다
            // eslint-disable-next-line @next/next/no-img-element
            <img src={applicant.profileImageUrl} alt="" className="size-full object-cover" />
          ) : (
            <ProfileFillIcon aria-hidden className="size-5" />
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-start gap-1">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-title-0 font-title text-fg-primary truncate">
                {applicant.nickname}
              </span>
              <span className="text-body-xs font-body-normal text-fg-secondary">
                {formatAppliedAt(appliedAt)} 신청
              </span>
            </div>
            {aside}
          </div>
          {message && (
            <p className="text-body-sm font-body-normal text-fg-secondary break-keep">{message}</p>
          )}
        </div>
      </div>
      {children}
    </li>
  );
}

type PendingCardProps = {
  request: ParticipationRequest;
  pending: boolean;
  onApprove: () => void;
  onReject: () => void;
  onConfirmInvalid: () => void;
};

/** 대기중 탭 카드. 한도 초과로 무효가 된 신청은 승인할 수 없고 확인만 한다(위키 5.5). */
export function PendingRequestCard({
  request,
  pending,
  onApprove,
  onReject,
  onConfirmInvalid,
}: PendingCardProps) {
  if (request.status === "INVALIDATED") {
    return (
      <CardFrame request={request}>
        <p className="text-label-sm font-label-normal text-fg-caution">
          해당 사용자가 참여할 수 있는 챌린지가 초과되었습니다. 확인하면 승인 대기 목록에서 이
          신청이 사라져요.
        </p>
        <div className="flex justify-end">
          <Button variant="neutral" size="md" disabled={pending} onClick={onConfirmInvalid}>
            확인
          </Button>
        </div>
      </CardFrame>
    );
  }

  return (
    <CardFrame request={request}>
      <div className="flex justify-end gap-2">
        <Button variant="neutral" size="md" disabled={pending} onClick={onReject}>
          거절하기
        </Button>
        <Button size="md" disabled={pending} onClick={onApprove}>
          승인하기
        </Button>
      </div>
    </CardFrame>
  );
}

const RESULT_BADGE: Record<string, { label: string; className: string }> = {
  ACTIVE: { label: "승인 완료", className: "bg-surface-success-subtle text-success" },
  REJECTED: { label: "거절 완료", className: "bg-surface-secondary text-fg-primary" },
};

/**
 * 처리 완료 탭 카드(Figma `7084:29231`): 오른쪽에 승인 완료·거절 완료 배지.
 * TODO: 처리 시각은 응답에 없어 백엔드가 주면 붙인다.
 */
export function ProcessedRequestCard({ request }: { request: ParticipationRequest }) {
  const badge = RESULT_BADGE[request.status];
  return (
    <CardFrame
      request={request}
      aside={
        badge && (
          <Badge className={cn("rounded-max font-title px-3", badge.className)}>
            {badge.label}
          </Badge>
        )
      }
    />
  );
}
