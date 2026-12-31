"use client";

import Image from "next/image";
import Link from "next/link";

import { useMyParticipation } from "@/features/challenge/use-my-participation";
import { ArrowRightIcon } from "@/shared/ui/icons";

import { useParticipationRequests } from "../use-participation-requests";

/**
 * 챌린지 상세 팀원 탭 위 참여 신청 진입 카드(Figma "Participation Requests Banner" `7084:28135`).
 * 방장에게 대기 중인 신청(무효 신청 포함, 방장이 확인해야 한다)이 있을 때만 보이고 누르면 참여 신청 관리로 간다.
 * 대기 목록은 더보기 메뉴 배지와 같은 쿼리라 따로 요청하지 않는다.
 */
export function RequestsEntryCard({
  challengeId,
  isParticipant,
}: {
  challengeId: string;
  isParticipant: boolean;
}) {
  const { data: participation } = useMyParticipation(challengeId, isParticipant);
  const isHost = participation?.myRole === "HOST";
  const { data } = useParticipationRequests(challengeId, "PENDING", isHost);
  const count = data?.items.length ?? 0;
  if (!isHost || count === 0) return null;

  return (
    <div className="px-4 pt-[13px]">
      <Link
        href={`/challenges/${challengeId}/manage/requests`}
        className="border-line-subtle bg-surface-primary rounded-16 focus-visible:ring-line-focus flex items-center gap-3 border px-3 py-4 focus-visible:ring-2 focus-visible:outline-none"
      >
        <Image src="/images/grapic-notification-request.svg" alt="" width={36} height={36} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-title-0 font-title text-fg-primary">참여 신청 {count}건</span>
          <span className="text-body-sm font-body-normal text-fg-secondary">
            새로운 참여 신청이 도착했어요!
          </span>
        </span>
        <ArrowRightIcon aria-hidden className="text-icon-sub shrink-0" />
      </Link>
    </div>
  );
}
