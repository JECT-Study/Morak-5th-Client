"use client";

import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import type { MyParticipationItem } from "../types";
import { useArchivedChallenges } from "../use-archived-challenges";
import RecruitingCard from "./recruiting/recruiting-card";

/**
 * 챌린지 기록(Figma `7321:27368`, 위키 6.8). 과거 챌린지를 최근 순으로 보인다.
 * 완주와 퇴출만 배지로 구분하고, 시안에 없는 결과(조기 종료·폐기)에는 배지를 붙이지 않는다.
 * 카드는 시안대로 모집 카드(`Challge card/`)를 쓴다.
 * 누르면 당시 상세로 간다(종료된 챌린지는 상세가 읽기 전용이고, 인증 탭에서 지난 인증 사진을 볼 수 있다).
 * TODO: 범위(폐기된 챌린지 포함 여부 등)는 [OPEN, FE-O8]이라 서버가 주는 보관함 목록을 그대로 보인다.
 */
export default function ArchivedChallenges() {
  const {
    data,
    isPending,
    isError,
    refetch,
    isRefetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useArchivedChallenges();

  if (isPending) {
    return (
      <main
        aria-busy="true"
        aria-label="지난 챌린지를 불러오는 중"
        className="flex flex-col gap-4 p-4"
      >
        <Skeleton className="rounded-16 h-30" />
        <Skeleton className="rounded-16 h-30" />
        <Skeleton className="rounded-16 h-30" />
      </main>
    );
  }

  if (isError) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4">
        <p className="text-body-md font-body-normal text-fg-tertiary">정보를 불러오지 못했어요.</p>
        <Button variant="outline" size="md" onClick={() => refetch()} disabled={isRefetching}>
          다시 시도
        </Button>
      </main>
    );
  }

  const items = data.pages.flatMap((page) => page.items);
  if (items.length === 0) {
    return (
      <main className="flex flex-1 items-center justify-center p-4">
        <p className="text-body-md font-body-normal text-fg-tertiary">
          아직 지난 챌린지 기록이 없어요.
        </p>
      </main>
    );
  }

  return (
    <main className="flex flex-col gap-3 p-4">
      <ul aria-label="지난 챌린지" className="flex flex-col gap-4">
        {items.map((item) => (
          <li key={item.participationId}>
            <RecruitingCard challenge={toCard(item)} ended result={RESULTS[item.myStatus]} />
          </li>
        ))}
      </ul>
      {hasNextPage && (
        <Button
          variant="outline"
          size="md"
          fullWidth
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
        >
          {isFetchingNextPage ? "불러오는 중이에요" : "더 보기"}
        </Button>
      )}
    </main>
  );
}

const RESULTS: Partial<Record<string, "completed" | "expelled">> = {
  COMPLETED: "completed",
  EXPELLED: "expelled",
};

const toCard = (item: MyParticipationItem) => ({
  id: item.challengeId,
  title: item.title,
  description: item.description,
  category: item.category,
  startDate: item.startDate,
  endDate: item.endDate,
  capacity: item.capacity,
  currentCount: item.currentCount,
  pointAmount: item.pointAmount,
  coverImageUrl: item.coverImageUrl,
});
