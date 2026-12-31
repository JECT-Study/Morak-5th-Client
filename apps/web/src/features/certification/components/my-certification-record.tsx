"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Popover } from "radix-ui";
import type { ReactNode } from "react";

import { useAccountChallenge } from "@/features/challenge/use-challenge";
import { AccountGate } from "@/features/records/components/account-gate";
import { ApiError } from "@/shared/api/client";
import { todayKst } from "@/shared/lib/date";
import { Button } from "@/shared/ui/button";
import { ArrowRightIcon, InfoIcon } from "@/shared/ui/icons";
import { LoadingState } from "@/shared/ui/spinner";

import type { MyCertificationRecord } from "../types";
import { useMyCertificationRecord } from "../use-my-certification-record";

type Day = MyCertificationRecord["days"][number];

const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86400000;
const shortDate = (date: string) => {
  const [, month, day] = date.split("-").map(Number);
  return `${month}/${day}`;
};

function statusOf(day: Day) {
  switch (day.status) {
    case "PENDING":
      return { label: "검수 중", color: "text-fg-info" };
    case "APPROVED":
    case "AUTO_APPROVED":
      return { label: "성공", color: "text-success" };
    case "REJECTED":
      return { label: "실패 · 거절", color: "text-danger" };
    case "FAILED":
    case "NOT_SUBMITTED":
      return { label: "실패 · 미제출", color: "text-danger" };
    default:
      return { label: "상태 확인 중", color: "text-fg-secondary" };
  }
}

export default function MyCertificationRecordScreen() {
  const { id } = useParams<{ id: string }>();
  return (
    <AccountGate>
      {(userId) => <MyRecordBody key={`${userId}:${id}`} userId={userId} challengeId={id} />}
    </AccountGate>
  );
}

function MyRecordBody({ userId, challengeId }: { userId: number; challengeId: string }) {
  const record = useMyCertificationRecord(userId, challengeId);
  const challenge = useAccountChallenge(userId, challengeId);
  if (record.isPending || challenge.isPending)
    return <LoadingState label="인증 기록을 불러오는 중" />;
  if (record.isError || challenge.isError || !record.data || !challenge.data) {
    const error = record.error ?? challenge.error;
    const denied =
      error instanceof ApiError && error.status === 403 && error.code !== "ACCOUNT_CHANGED";
    const accountChanged = error instanceof ApiError && error.code === "ACCOUNT_CHANGED";
    return (
      <main className="flex flex-1 flex-col items-center gap-4 p-8">
        <p role="alert">
          {denied
            ? "참여한 챌린지의 인증 기록만 볼 수 있어요."
            : accountChanged
              ? "계정이 변경됐어요. 화면을 다시 열어 주세요."
              : "인증 기록을 불러오지 못했어요."}
        </p>
        {!denied && !accountChanged && (
          <Button
            variant="outline"
            onClick={() => {
              void record.refetch();
              void challenge.refetch();
            }}
          >
            다시 시도
          </Button>
        )}
      </main>
    );
  }

  const data = record.data;
  const today = todayKst();
  const todayRecord = data.days.find((day) => day.certDate === today);
  const past = data.days.filter((day) => day.certDate !== today);
  const total = dayNumber(data.endDate) - dayNumber(data.startDate) + 1;
  const progress = Math.max(1, Math.min(total, dayNumber(today) - dayNumber(data.startDate) + 1));
  const group =
    challenge.data.visibility === "PRIVATE"
      ? "비공개 그룹"
      : challenge.data.pointAmount > 0
        ? "포인트 공개 그룹"
        : "공개 그룹";
  return (
    <main className="flex flex-col px-4 pt-[9px] pb-8">
      <section
        aria-label="챌린지 인증 현황"
        className="border-line rounded-12 min-h-[158px] border px-4 pt-4 pb-[13px]"
      >
        <h2 className="text-title-0 font-title text-fg-neutral">{challenge.data.title}</h2>
        <p className="text-body-sm font-body-normal text-fg-secondary mt-1">
          {total}일 중 {progress}일 째 · {group}
        </p>
        <div className="border-line mt-3 flex items-center justify-between border-t pt-3">
          <div className="w-[116px] shrink-0">
            <InfoTip
              label="내 인증률"
              title="내 인증률이란?"
              tail={{ left: 2, gap: 6, side: "start" }}
            >
              해야 했던 인증 중 승인된 비율이에요! 미제출은 포함하고 면제일은 빼요. 팀 달성률과는
              달라요!
            </InfoTip>
            <p className="text-title-2 font-title mt-1">
              {data.certificationRate === null ? "-" : `${data.certificationRate}%`}
            </p>
          </div>
          <div aria-hidden className="bg-line h-12 w-px shrink-0" />
          <div className="w-[116px] shrink-0">
            <InfoTip
              label="누적 실패"
              title="퇴장 기준이란?"
              tail={{ left: -7, gap: 9, side: "end" }}
            >
              누적 실패가 전체 인증 횟수의 15% 이상이면 퇴장 대상이에요. 소수점은 올림해요
              <ul className="mt-1 list-disc pl-5">
                <li>14일 챌린지 : 14 X 15% = 2.1 → 3회</li>
                <li>공지 당일은 인증 의무가 없고, 다음 날 퇴장하며 참여 포인트는 차감돼요</li>
              </ul>
            </InfoTip>
            <p className="mt-1 flex flex-wrap items-baseline gap-1">
              <span className="text-title-2 font-title">{data.failCount}회</span>
              <span className="text-body-xs font-body-normal text-fg-secondary">
                · 퇴장 기준 {data.expelThreshold}회
              </span>
            </p>
          </div>
        </div>
      </section>
      {todayRecord && (
        <TodayCard
          day={todayRecord}
          challengeId={challengeId}
          canCertify={
            challenge.data.status === "IN_PROGRESS" &&
            challenge.data.myParticipationStatus === "ACTIVE"
          }
        />
      )}
      <section aria-label="지난 인증" className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-title-0 font-title text-fg-neutral">지난 인증</h2>
          <InfoTip
            label="상태 설명"
            title="상태 설명"
            tail={{ left: -1, gap: 11, side: "end" }}
            small
          >
            <ul className="list-disc pl-5">
              <li>검수 중 : 제출 후 판정 전, 피드에 아직 안 보여요.</li>
              <li>실패 : 거절됨, 사유를 볼 수 있어요.</li>
              <li>미제출 : 23:59까지 안 냄, 실패로 집계</li>
            </ul>
          </InfoTip>
        </div>
        {past.length === 0 ? (
          <p className="text-body-sm text-fg-tertiary py-12 text-center">
            아직 지난 인증이 없어요.
          </p>
        ) : (
          <ul className="divide-line-subtle mt-3 divide-y">
            {past.map((day) => (
              // 줄 선이 높이 44 안에 들어가게 한 줄씩 겹친다.
              <li key={day.certDate} className="not-first:-mt-px">
                <Link
                  className="flex min-h-11 items-center gap-3 py-3"
                  href={
                    day.certificationId !== null
                      ? `/challenges/${encodeURIComponent(challengeId)}/certifications/${day.certificationId}`
                      : `/challenges/${encodeURIComponent(challengeId)}/records/${encodeURIComponent(day.certDate)}`
                  }
                >
                  <time
                    className="text-body-sm text-fg-neutral w-[60px] shrink-0"
                    dateTime={day.certDate}
                  >
                    {shortDate(day.certDate)}
                  </time>
                  <span className={`text-label-md font-label-normal flex-1 ${statusOf(day).color}`}>
                    {statusOf(day).label}
                  </span>
                  {day.status === "PENDING" && (
                    <span className="text-body-xs text-fg-tertiary">내일 판정</span>
                  )}
                  <ArrowRightIcon
                    aria-hidden
                    className="text-icon-default size-4"
                    strokeWidth={1}
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

function TodayCard({
  day,
  challengeId,
  canCertify,
}: {
  day: Day;
  challengeId: string;
  canCertify: boolean;
}) {
  const notSubmitted = day.status === "NOT_SUBMITTED";
  const status = statusOf(day);
  return (
    <section
      aria-label="오늘 인증"
      className={`${notSubmitted ? "bg-surface-danger-subtle" : "bg-surface-secondary"} rounded-12 mt-[27px] flex min-h-[81px] items-center justify-between gap-3 px-4 py-2`}
    >
      <div className="flex flex-col gap-0.5">
        <p className="text-body-sm text-fg-primary">{shortDate(day.certDate)} 오늘</p>
        <p className={`text-title-0 font-title ${notSubmitted ? "text-danger" : status.color}`}>
          {notSubmitted ? "아직 안 냈어요" : status.label}
        </p>
        {notSubmitted && <p className="text-body-xs text-fg-neutral">23:59까지</p>}
      </div>
      {notSubmitted && canCertify && (
        <Button asChild size="sm">
          <Link href={`/challenges/${encodeURIComponent(challengeId)}/certifications/new`}>
            인증 하기
          </Link>
        </Button>
      )}
    </section>
  );
}

function InfoTip({
  label,
  title,
  children,
  tail,
  small = false,
}: {
  label: string;
  title: string;
  children: ReactNode;
  /** 시안의 꼬리 자리: 느낌표 왼쪽 끝에서의 거리, 느낌표 아래 간격, 꼬리가 붙는 말풍선 모서리 */
  tail: { left: number; gap: number; side: "start" | "end" };
  small?: boolean;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={`${small ? "text-body-xs" : "text-label-md font-label-normal -my-0.5"} text-fg-secondary flex min-h-6 items-center gap-1`}
          aria-label={small ? label : `${label} 설명`}
        >
          <span>{label}</span>
          <span className="relative">
            {small ? (
              <InfoIcon aria-hidden className="size-3" strokeWidth={0.8} />
            ) : (
              <InfoIcon aria-hidden className="text-icon-sub size-4" />
            )}
            {/* 말풍선 꼬리가 놓일 자리(폭 7). 글자가 아니라 느낌표 아래에 붙인다. */}
            <Popover.Anchor className="absolute inset-y-0 w-[7px]" style={{ left: tail.left }} />
          </span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label={title}
          side="bottom"
          align={tail.side}
          sideOffset={tail.gap}
          collisionPadding={16}
          className={`bg-surface-inverse text-fg-inverse rounded-8 text-body-sm font-body-normal shadow-raised z-50 w-[254px] max-w-[calc(100vw-32px)] px-3 py-2 outline-none ${tail.side === "end" ? "rounded-tr-none" : "rounded-tl-none"}`}
        >
          {/* radix가 아래쪽 말풍선의 꼬리를 180도 돌리므로 뒤집어 그린다. */}
          <Popover.Arrow asChild width={7} height={6}>
            <svg viewBox="0 0 7 6" className="fill-surface-inverse">
              <path d={tail.side === "end" ? "M0 0H7L0 6Z" : "M0 0H7V6Z"} />
            </svg>
          </Popover.Arrow>
          <p className="font-title mb-1">{title}</p>
          <div>{children}</div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
