"use client";

import Image from "next/image";
import { useRef } from "react";
import { Dialog, Tabs } from "radix-ui";
import { INTERESTS } from "@/features/onboarding/profile";
import { useMemberProfile } from "@/features/profile/use-user-profile";
import ProfileMoraki from "@/features/shop/components/profile-moraki";
import { useMedalCatalog, useMemberRecord, useUserMedals } from "@/features/records/use-records";
import { ApiError } from "@/shared/api/client";
import AppHeader from "@/shared/layout/app-header";
import { Avatar } from "@/shared/ui/avatar";
import { SkeletonImage } from "@/shared/ui/skeleton-image";
import { Button } from "@/shared/ui/button";
import { LoadingState } from "@/shared/ui/spinner";
import { earnedMedalCount, medalStatus } from "../member-medal-status";

export function MemberProfile({
  viewerId,
  challengeId,
  targetId,
  onClose,
  restoreFocus,
}: {
  viewerId: number;
  challengeId: number;
  targetId: number;
  onClose: () => void;
  restoreFocus: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const record = useMemberRecord(viewerId, challengeId, targetId);
  const profile = useMemberProfile(viewerId, targetId);
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="bg-surface-inverse/60 fixed inset-0 z-40" />
        <Dialog.Content
          ref={dialogRef}
          className="bg-background-primary max-w-app fixed inset-0 z-50 mx-auto flex flex-col overflow-y-auto outline-none"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            dialogRef.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            restoreFocus();
          }}
        >
          <Dialog.Title className="sr-only">프로필</Dialog.Title>
          <Dialog.Description className="sr-only">팀원 프로필과 기록</Dialog.Description>
          <AppHeader title="프로필" nested borderless onBack={onClose} />
          {profile.isPending ? (
            <LoadingState label="프로필 불러오는 중" />
          ) : profile.isError ? (
            <QueryError error={profile.error} retry={() => void profile.refetch()} />
          ) : (
            <div className="flex flex-1 flex-col">
              <section className="flex flex-col gap-6 p-4" aria-label="프로필 정보">
                <ProfileMoraki
                  outfitImageUrl={profile.data.outfitImageUrl}
                  stage={profile.data.morakiStage}
                />
                <div className="flex items-center gap-4">
                  <Avatar
                    imageUrl={profile.data.profileImageUrl}
                    className="!rounded-16 size-14"
                    iconClassName="size-[34px]"
                  />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="text-title-2-5 font-title text-fg-primary">
                      {profile.data.nickname}
                    </p>
                    <p className="text-body-md text-fg-tertiary">
                      관심 분야 :{" "}
                      {profile.data.interests
                        .map(
                          (value) => INTERESTS.find((item) => item.value === value)?.label ?? value,
                        )
                        .join(" · ")}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col gap-3">
                  {profile.data.bio && (
                    <div className="flex flex-col gap-1">
                      <p className="text-label-md text-fg-primary">한줄 소개</p>
                      <p className="text-body-md text-fg-secondary">{profile.data.bio}</p>
                    </div>
                  )}
                  {profile.data.profileLinkUrl && (
                    <a
                      className="border-line-subtle rounded-max text-label-sm text-fg-secondary flex h-8 w-fit max-w-full items-center gap-1 border px-3"
                      href={profile.data.profileLinkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Image src="/images/chat-profile-link.svg" width={16} height={16} alt="" />
                      <span className="truncate">{profile.data.profileLinkUrl}</span>
                    </a>
                  )}
                </div>
              </section>
              <Tabs.Root defaultValue="record" className="flex flex-1 flex-col">
                <Tabs.List aria-label="프로필 탭" className="border-line-subtle flex border-b px-4">
                  {(
                    [
                      ["record", "기록현황"],
                      ["medal", "메달"],
                    ] as const
                  ).map(([value, label]) => (
                    <Tabs.Trigger
                      key={value}
                      value={value}
                      className="text-title-0 font-title text-fg-tertiary data-[state=active]:border-line-focus data-[state=active]:text-fg-primary h-12 flex-1 data-[state=active]:border-b-[2.5px]"
                    >
                      {label}
                    </Tabs.Trigger>
                  ))}
                </Tabs.List>
                <Tabs.Content value="record" className="flex flex-1 flex-col">
                  {record.isPending ? (
                    <LoadingState label="팀원 기록 불러오는 중" />
                  ) : record.isError ? (
                    <QueryError error={record.error} retry={() => void record.refetch()} record />
                  ) : (
                    <Record record={record.data} />
                  )}
                </Tabs.Content>
                <Tabs.Content value="medal" className="flex flex-1 flex-col">
                  <Medals viewerId={viewerId} targetId={targetId} />
                </Tabs.Content>
              </Tabs.Root>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function QueryError({
  error,
  retry,
  record = false,
}: {
  error: Error;
  retry: () => void;
  record?: boolean;
}) {
  const changed = error instanceof ApiError && error.code === "ACCOUNT_CHANGED";
  const missing = error instanceof ApiError && error.status === 404;
  const forbidden = error instanceof ApiError && error.status === 403;
  return (
    <div className="flex flex-col items-center gap-4 p-8">
      <p role="alert">
        {changed
          ? "계정이 변경됐어요. 화면을 새로고침해 주세요."
          : record && forbidden
            ? "참여 확정된 팀원만 기록을 볼 수 있어요."
            : record
              ? "팀원 기록을 불러오지 못했어요."
              : "프로필을 불러오지 못했어요."}
      </p>
      {!missing && (
        <Button variant="outline" onClick={() => (changed ? window.location.reload() : retry())}>
          {changed ? "화면 새로고침" : "다시 시도"}
        </Button>
      )}
    </div>
  );
}

export function Record({
  record,
}: {
  record: NonNullable<ReturnType<typeof useMemberRecord>["data"]>;
}) {
  return (
    <section className="p-4">
      <h2 className="text-title-1 font-title text-fg-primary">개인 인증 현황</h2>
      <div className="flex flex-col items-center gap-5 py-8">
        <div className="relative h-[104px] w-[153px]">
          <Image
            src="/images/chat-profile-flame.svg"
            fill
            alt=""
            className="!top-0 !left-[-26.14%] !h-[138.46%] !w-[152.28%] max-w-none"
          />
        </div>
        <div className="flex w-full items-center justify-center gap-3">
          <div className="bg-surface-tertiary h-2 w-51 overflow-hidden rounded-full">
            <div
              className="from-surface-brand-subtle-pressed to-surface-brand h-full rounded-full bg-gradient-to-r"
              style={{ width: `${Math.max(0, Math.min(100, record.certificationRate ?? 0))}%` }}
            />
          </div>
          {record.certificationRate !== null && (
            <span className="text-title-2 font-title text-fg-brand">
              {record.certificationRate}%
            </span>
          )}
        </div>
      </div>
      <dl className="bg-surface-secondary rounded-16 grid grid-cols-3 p-4 text-center">
        {[
          [record.approvedCount, "인증 완료"],
          [`${record.currentStreak}일`, "연속 인증"],
          [`${record.weeklyCount}회`, "이번주 인증"],
        ].map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-label-md text-fg-secondary">{label}</dt>
            <dd className="text-title-2 font-title text-fg-primary">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Medals({ viewerId, targetId }: { viewerId: number; targetId: number }) {
  const earned = useUserMedals(viewerId, targetId);
  const catalog = useMedalCatalog(viewerId);
  if (earned.isPending || catalog.isPending) return <LoadingState label="메달 불러오는 중" />;
  if (earned.isError || catalog.isError)
    return (
      <div className="flex flex-col items-center gap-4 p-8">
        <p role="alert">메달을 불러오지 못했어요.</p>
        <Button
          variant="outline"
          onClick={() => {
            if (earned.isError) void earned.refetch();
            if (catalog.isError) void catalog.refetch();
          }}
        >
          다시 시도
        </Button>
      </div>
    );
  const count = earnedMedalCount(earned.data.medals);
  return (
    <section className="p-4">
      <h2 className="text-title-1 font-title text-fg-primary">
        메달 획득{" "}
        <span className={`text-title-0 ${count === 0 ? "text-fg-disabled" : "text-fg-primary"}`}>
          {count}
        </span>
      </h2>
      <ul className="mt-4 grid grid-cols-3 gap-x-1 gap-y-2">
        {catalog.data.categories.flatMap((category) =>
          category.medals.map((medal) => {
            const isEarned = medalStatus(medal, category.category, earned.data.medals) === "earned";
            const icon =
              medal.iconUrl ?? earned.data.medals.find((item) => item.code === medal.code)?.iconUrl;
            return (
              <li
                key={medal.code}
                className="flex min-h-39 flex-col items-center gap-2 text-center"
              >
                <div className="bg-surface-tertiary rounded-32 flex size-24 items-center justify-center">
                  {isEarned ? (
                    <SkeletonImage
                      src={icon}
                      className="rounded-24 size-20"
                      imgClassName="object-contain"
                    />
                  ) : (
                    <Image src="/images/chat-profile-lock.svg" width={34} height={34} alt="" />
                  )}
                </div>
                <span
                  className={`text-body-lg ${isEarned ? "text-fg-secondary" : "text-fg-disabled"}`}
                  aria-hidden={!isEarned}
                >
                  {isEarned ? category.name : "???"}
                </span>
                <span className="sr-only">{isEarned ? "획득" : "잠금"}</span>
              </li>
            );
          }),
        )}
      </ul>
    </section>
  );
}
