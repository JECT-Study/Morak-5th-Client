import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Badge } from "@/shared/ui/badge";
import { ArrowRightIcon, ClockFillIcon, ImageFillIcon, ProfileFillIcon } from "@/shared/ui/icons";

import type { ChallengeListItem } from "../../recruiting-types";
import { countDays, formatMonthDay, formatStartDDay } from "../../utils";
import { CATEGORY_META } from "../category-picker";

/**
 * 모집중 목록의 챌린지 한 줄(위키 5.2: 카테고리, 제목, 기간, 참여 포인트, 인원). 누르면 상세로 간다.
 * 인증 방법은 목록 응답에 없어 표시하지 않는다.
 * 같은 카드를 마이페이지 "챌린지 기록"(Figma `7321:27368`)이 `ended`로 쓴다.
 * 끝난 챌린지라 모집 마감 배지와 시작 D-day는 숨기고, 오른쪽에 내 결과 배지와 화살표를 붙인다.
 */
export default function RecruitingCard({
  challenge,
  ended = false,
  result,
}: {
  challenge: ChallengeListItem;
  ended?: boolean;
  /** `ended`일 때 내 결과. 시안에 배지가 없는 결과(조기 종료 등)는 넘기지 않는다. */
  result?: "completed" | "expelled";
}) {
  const { id, title, category, startDate, endDate, capacity, currentCount, pointAmount } =
    challenge;
  const isFull = !ended && currentCount >= capacity;
  const [today, setToday] = useState<Date | null>(null);

  useEffect(() => {
    if (ended) return;
    const timer = window.setTimeout(() => setToday(new Date()), 0);
    return () => window.clearTimeout(timer);
  }, [ended]);

  return (
    <Link
      href={`/challenges/${id}`}
      className="bg-surface-primary rounded-16 shadow-raised focus-visible:ring-line-focus flex gap-3.5 p-4 focus-visible:ring-2 focus-visible:outline-none"
    >
      <div className="bg-surface-tertiary rounded-16 relative flex size-14 shrink-0 items-center justify-center overflow-hidden">
        {challenge.coverImageUrl ? (
          // TODO: 이미지 저장소 도메인이 정해지면 next.config의 images.remotePatterns에 등록하고 최적화를 켠다.
          <Image
            src={challenge.coverImageUrl}
            alt=""
            fill
            sizes="56px"
            unoptimized
            className="object-cover"
          />
        ) : (
          <ImageFillIcon aria-hidden className="text-icon-disabled" />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-1">
          <Badge
            variant="neutral"
            size="sm"
            className="bg-surface-secondary text-fg-neutral font-title"
          >
            {CATEGORY_META[category].label}
          </Badge>
          {isFull && (
            <Badge variant="outline" size="sm">
              모집 마감
            </Badge>
          )}
        </div>
        <h2 className="text-title-0 font-title text-fg-neutral truncate">{title}</h2>
        <dl className="text-caption font-body-normal text-fg-tertiary flex flex-col gap-1">
          <div className="flex items-center gap-[3px]">
            <ProfileFillIcon aria-hidden className="text-icon-sub shrink-0" />
            <dt className="sr-only">인원</dt>
            <dd>
              {currentCount} / {capacity}명
            </dd>
            {pointAmount > 0 && (
              <>
                <dt className="sr-only">참여 포인트</dt>
                <dd>· {pointAmount.toLocaleString("ko-KR")}P</dd>
              </>
            )}
          </div>
          <div className="flex items-center gap-[3px]">
            <ClockFillIcon aria-hidden className="text-icon-sub shrink-0" />
            <dt className="sr-only">시작일과 기간</dt>
            <dd className="truncate">
              {formatMonthDay(startDate)} 시작 · {countDays(startDate, endDate)}일 기간
              {today && ` · ${formatStartDDay(startDate, today)}`}
            </dd>
          </div>
        </dl>
      </div>
      {ended && (
        // 시안은 화살표 상자가 카드 안쪽 여백으로 11px 나와 있다(Figma 7507:38045).
        <div className="-mr-[11px] -ml-1.5 flex shrink-0 items-center">
          {result && (
            <Badge
              variant={result === "completed" ? "success" : "danger"}
              className="font-title min-w-11"
            >
              {result === "completed" ? "완주" : "퇴출"}
            </Badge>
          )}
          <ArrowRightIcon aria-hidden className="text-fg-neutral size-6" />
        </div>
      )}
    </Link>
  );
}
