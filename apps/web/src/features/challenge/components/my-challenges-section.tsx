"use client";

import HomeAlertSlot from "@/features/home/components/home-alert-slot";
import { ApiError } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { myChallengesMock } from "@/mocks/data/my-challenges";

import { toPendingChallengeCard, useMyChallenges } from "../my-challenges";
import { usePendingApplications } from "../use-pending-applications";
import ChallengeCardCarousel from "./challenge-card-carousel";
import MyChallengesEmpty from "./my-challenges-empty";

const MOCKING = process.env.NEXT_PUBLIC_API_MOCKING === "enabled";

/**
 * 홈 내 챌린지(GET /users/me/participations, HOME). 위키 5.1.
 * - 비로그인(401)이면 빈 상태와 같은 안내를 보여 준다(비로그인 홈은 [OPEN, FE-O2]).
 * - 맨 위 알림 칸(HomeAlertSlot)은 카드 목록을 못 받아도 따로 보인다.
 * - 방장 승인을 기다리는 신청(GET /users/me/participations?status=PENDING)은 참여 중 카드 뒤에 승인대기 카드로 붙인다.
 *   이 목록을 못 받으면 참여 중 카드만 보인다.
 */
export default function MyChallengesSection() {
  const { data, error, isPending, refetch, isRefetching } = useMyChallenges();
  const pendingApplications = usePendingApplications();
  const active = MOCKING ? myChallengesMock : data;
  const pendingCards = (pendingApplications.data ?? []).map(toPendingChallengeCard);
  const challenges = active && [...active, ...pendingCards];

  // 참여 중이 없을 때 승인대기 목록까지 기다려야 빈 화면이 잠깐 보이지 않는다.
  const waitingPending = !active?.length && pendingApplications.isPending;
  if (!MOCKING && (isPending || waitingPending)) {
    return (
      <>
        <HomeAlertSlot challenges="loading" />
        <div aria-busy="true" aria-label="내 챌린지를 불러오는 중" className="px-4">
          <Skeleton className="rounded-20 h-[480px]" />
        </div>
      </>
    );
  }

  if (!MOCKING && error && !(error instanceof ApiError && error.status === 401)) {
    return (
      <>
        <HomeAlertSlot challenges="present" />
        <div className="flex flex-col items-center gap-4 px-4 py-16">
          <p className="text-body-md font-body-normal text-fg-tertiary">
            정보를 불러오지 못했어요.
          </p>
          <Button variant="outline" size="md" onClick={() => refetch()} disabled={isRefetching}>
            다시 시도
          </Button>
        </div>
      </>
    );
  }

  if (!challenges || challenges.length === 0) {
    return (
      <>
        <HomeAlertSlot challenges="empty" />
        <MyChallengesEmpty />
      </>
    );
  }

  return (
    <>
      <HomeAlertSlot challenges="present" />
      <ChallengeCardCarousel challenges={challenges} />
    </>
  );
}
