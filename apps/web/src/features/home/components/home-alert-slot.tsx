"use client";

import Link from "next/link";
import { useEffect, type ComponentType, type SVGProps } from "react";

import { useChallenge } from "@/features/challenge/use-challenge";
import { useMarkNotificationRead } from "@/features/notification/use-notifications";
import { useClockValue } from "@/shared/lib/use-clock-value";
import { cn } from "@/shared/lib/utils";
import {
  DraftAlertIcon,
  DraftArrowIcon,
  DraftCalendarIcon,
  DraftCameraIcon,
  DraftFlagIcon,
  DraftPersonAddIcon,
  DraftPointIcon,
  DraftTrophyIcon,
} from "@/shared/ui/icons";
import { Skeleton } from "@/shared/ui/skeleton";

import { remainingMinutes, toHomeSlotContent } from "../home-slot";
import type { HomeBanner, HomeBannerType } from "../types";
import { useHomeBanner } from "../use-home-banner";

/** 마감이 지났는데 서버가 아직 같은 내용을 주면(기기 시계가 빠른 경우) 이 간격으로 다시 받는다. */
const EXPIRED_REFETCH_MS = 30_000;

const ICON: Record<HomeBannerType, [ComponentType<SVGProps<SVGSVGElement>>, string]> = {
  DEADLINE_SOON: [DraftCameraIcon, "text-danger"],
  EXPELLED: [DraftAlertIcon, "text-danger"],
  CERTIFICATION_REJECTED: [DraftAlertIcon, "text-danger"],
  LAST_CHANCE: [DraftCameraIcon, "text-danger"],
  NOT_JOINED: [DraftPointIcon, "text-icon-default"],
  CHALLENGE_ENDED: [DraftTrophyIcon, "text-success"],
  PENDING_APPLICATIONS: [DraftPersonAddIcon, "text-fg-info"],
  TODO_TODAY: [DraftCameraIcon, "text-icon-default"],
  STARTS_SOON: [DraftFlagIcon, "text-fg-info"],
  ALL_DONE: [DraftCalendarIcon, "text-success"],
  BROWSE: [DraftFlagIcon, "text-icon-default"],
};

type HomeAlertSlotProps = {
  /** 내 챌린지 목록. BROWSE는 빈 홈이면 숨기고, 아직 모르면 자리만 둔다 */
  challenges: "loading" | "empty" | "present";
};

/**
 * 홈 알림 칸(Figma `7653:33826`, 가시안). 서버가 고른 가장 중요한 하나를 보이고, 누르면 관련 화면으로 간다.
 * 로그인하지 않았거나 응답을 못 받았거나 모르는 종류면 숨긴다.
 */
export default function HomeAlertSlot({ challenges }: HomeAlertSlotProps) {
  const { data, isPending, isError, refetch } = useHomeBanner();

  if (isError) return null;
  if (isPending || (data.type === "BROWSE" && challenges === "loading")) {
    // 빈 홈의 안내는 화면 가운데에 있어 자리를 잡아 두지 않는다.
    return challenges === "empty" ? null : <Skeleton className="rounded-16 mx-4 h-19 shrink-0" />;
  }
  if (data.type === "BROWSE" && challenges === "empty") return null;
  return <HomeAlertLink banner={data} onExpire={refetch} />;
}

function HomeAlertLink({ banner, onExpire }: { banner: HomeBanner; onExpire: () => unknown }) {
  const markRead = useMarkNotificationRead();
  const { deadline, notificationId } = banner;
  const minutesLeft = useClockValue((now) =>
    deadline === null ? Infinity : remainingMinutes(deadline, now.getTime()),
  );
  const expired = minutesLeft === 0;

  useEffect(() => {
    if (!expired) return;
    onExpire();
    const timer = setInterval(onExpire, EXPIRED_REFETCH_MS);
    return () => clearInterval(timer);
  }, [expired, onExpire]);

  // 포인트 없는 챌린지면 포인트 문구를 빼고, 퇴장은 챌린지가 끝났을 때만 결과로 보낸다. 칸 응답에 없어 이 두 종류일 때만 상세에서 확인한다.
  const mentionsPoint = banner.type === "CHALLENGE_ENDED" || banner.type === "EXPELLED";
  const { data: challenge } = useChallenge(String(banner.challengeId), {
    enabled: mentionsPoint && banner.challengeId !== null,
  });

  const content = toHomeSlotContent(banner, {
    minutesLeft,
    noPoint: mentionsPoint && challenge?.pointAmount === 0,
    ended: mentionsPoint && challenge?.status === "ENDED",
  });
  if (!content) return null;
  const [Icon, iconColor] = ICON[banner.type as HomeBannerType];

  return (
    <Link
      href={content.href}
      // 읽음 처리가 끝나기를 기다리지 않는다. 실패해도 이동은 된다.
      onClick={() => {
        if (notificationId !== null) markRead.mutate(notificationId);
      }}
      className="bg-background-secondary active:bg-surface-secondary-pressed focus-visible:ring-line-focus rounded-16 mx-4 flex h-19 shrink-0 items-center gap-3 px-4 focus-visible:ring-2 focus-visible:outline-none"
    >
      <span
        className={cn(
          "bg-surface-primary rounded-12 flex size-9 shrink-0 items-center justify-center",
          iconColor,
        )}
      >
        <Icon aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-title-0 font-title text-fg-neutral truncate">{content.title}</span>
        <span className="text-body-md font-body-normal text-fg-secondary truncate">
          {content.description}
        </span>
      </span>
      <DraftArrowIcon aria-hidden className="text-fg-tertiary mr-1 shrink-0" />
    </Link>
  );
}
