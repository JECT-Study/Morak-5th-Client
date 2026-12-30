"use client";

import Image from "next/image";
import Link from "next/link";

import PendingApplications from "@/features/challenge/components/pending-applications";
import { useChatIdentity } from "@/features/chat/use-chat-list";
import { useMyRecords, useUserMedals } from "@/features/records/use-records";
import {
  MedalSection,
  ProfileHeader,
  RecordSection,
} from "@/features/profile/components/profile-sections";
import { useUserProfile } from "@/features/profile/use-user-profile";
import { ApiError } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import { ArrowRightIcon } from "@/shared/ui/icons";
import { Skeleton } from "@/shared/ui/skeleton";

import { formatPoint } from "../format";
import { usePointLedger } from "../use-point-ledger";

/**
 * 마이페이지 본문(위키 6.2, Figma `2587:23465`·`4220:22542`·비로그인 `4002:31813`).
 * 프로필 → 개인 기록 → 획득 메달 → 사용 가능한 포인트 → 챌린지 기록 보기 → 승인 대기 중인 신청(있을 때만).
 * 프로필은 사용자 API, 기록과 메달은 각 전용 API를 사용한다.
 * 포인트 카드는 시안에 없지만 포인트 내역으로 가는 다른 길이 없어 남겨 둔다.
 */
export default function MySummary() {
  const identity = useChatIdentity();
  if (identity.isError) {
    const unauthenticated = identity.error instanceof ApiError && identity.error.status === 401;
    if (unauthenticated) return <LoginRequired />;
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4">
        <p className="text-body-md text-fg-tertiary">계정을 확인하지 못했어요.</p>
        <Button variant="outline" size="md" onClick={() => void identity.refetch()}>
          다시 시도
        </Button>
      </main>
    );
  }
  if (!identity.isFetchedAfterMount || !identity.data) return <MySummarySkeleton />;
  return <AuthenticatedSummary key={identity.data.userId} userId={identity.data.userId} />;
}

function AuthenticatedSummary({ userId }: { userId: number }) {
  const { data: profile, error, refetch, isRefetching } = useUserProfile(userId);
  const records = useMyRecords(userId);
  const medals = useUserMedals(userId, userId);

  if (!error && !profile) {
    return <MySummarySkeleton />;
  }

  if (error || !profile) {
    const unauthenticated = error instanceof ApiError && error.status === 401;
    if (unauthenticated) return <LoginRequired />;
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4">
        <p className="text-body-md font-body-normal text-fg-tertiary">정보를 불러오지 못했어요.</p>
        <Button variant="outline" size="md" onClick={() => refetch()} disabled={isRefetching}>
          다시 시도
        </Button>
      </main>
    );
  }

  return (
    <main className="flex flex-col gap-6 px-4 pt-6 pb-4">
      <ProfileHeader
        profile={profile}
        action={
          <Link
            href="/my/edit"
            className="border-line rounded-max text-body-sm font-body-normal text-fg-secondary focus-visible:ring-line-focus border px-4 py-1 focus-visible:ring-2 focus-visible:outline-none"
          >
            내 정보 수정
          </Link>
        }
      />
      <div className="mt-5 mb-2">
        {records.data ? (
          <RecordSection profile={records.data} />
        ) : records.isError ? (
          <RetrySection label="인증 기록" retry={() => void records.refetch()} />
        ) : (
          <Skeleton className="rounded-16 h-[300px]" />
        )}
      </div>
      {medals.data ? (
        <MedalSection medals={medals.data.medals} />
      ) : medals.isError ? (
        <RetrySection label="메달" retry={() => void medals.refetch()} />
      ) : (
        <Skeleton className="rounded-16 h-[184px]" />
      )}
      <PointSummary />
      <Link
        href="/my/challenges"
        className="bg-surface-secondary rounded-16 text-label-md font-label-normal text-fg-primary focus-visible:ring-line-focus flex items-center justify-between gap-3 p-4 focus-visible:ring-2 focus-visible:outline-none"
      >
        챌린지 기록 보기
        <ArrowRightIcon aria-hidden className="text-icon-default size-4" />
      </Link>
      <PendingApplications />
    </main>
  );
}

function RetrySection({ label, retry }: { label: string; retry: () => void }) {
  return (
    <p className="text-body-sm text-fg-tertiary">
      {label}을 불러오지 못했어요.{" "}
      <button type="button" className="underline" onClick={retry}>
        다시 시도
      </button>
    </p>
  );
}

/** 비로그인 안내(Figma `4002:31813`). 시안과 달리 하단 탭은 남긴다(12/30 오너 결정). */
function LoginRequired() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-4">
      <Image src="/images/morak-flame.svg" alt="" width={100} height={100} />
      <div className="flex flex-col items-center gap-4 text-center break-keep">
        <div className="flex flex-col gap-[5px]">
          <h2 className="text-title-1 font-title text-fg-neutral">로그인이 필요해요!</h2>
          <p className="text-body-lg font-body-normal text-fg-secondary">
            로그인하고 내 챌린지 기록을 확인해 보세요.
          </p>
        </div>
        <Button asChild variant="neutral" size="md">
          <Link href="/login">로그인하기</Link>
        </Button>
      </div>
    </main>
  );
}

function MySummarySkeleton() {
  return (
    <main
      aria-busy="true"
      aria-label="내 정보를 불러오는 중"
      className="flex flex-col gap-6 px-4 pt-6 pb-4"
    >
      <div className="flex flex-col items-center gap-3">
        <Skeleton className="size-[108px] rounded-[40px]" />
        <Skeleton className="h-8 w-32" />
      </div>
      <Skeleton className="rounded-16 mt-5 mb-2 h-[300px]" />
      <Skeleton className="rounded-16 h-[184px]" />
      <Skeleton className="rounded-16 h-13" />
    </main>
  );
}

/** 사용 가능한 포인트(서버 잔액 그대로, 위키 3.4) + 포인트 내역 진입. 본인 화면에서만 쓴다. */
function PointSummary() {
  const { data, isPending, isError } = usePointLedger();

  return (
    <Link
      href="/my/points"
      className="bg-surface-primary border-line-subtle rounded-12 focus-visible:ring-line-focus flex items-center justify-between gap-3 border p-4 focus-visible:ring-2 focus-visible:outline-none"
    >
      <span className="flex flex-col gap-1">
        <span className="text-label-md font-label-normal text-fg-tertiary">사용 가능한 포인트</span>
        {isPending ? (
          <Skeleton className="h-7 w-24" />
        ) : (
          <span className="text-title-2 font-title text-fg-primary">
            {/* 불러오지 못했으면 0P로 보이지 않게 대시를 쓴다(위키 3.2). */}
            {isError ? "-" : formatPoint(data.pages[0].balance)}
          </span>
        )}
      </span>
      <span className="text-label-md font-label-normal text-fg-secondary flex items-center gap-0.5">
        포인트 내역
        <ArrowRightIcon aria-hidden className="text-icon-default size-4" />
      </span>
    </Link>
  );
}
