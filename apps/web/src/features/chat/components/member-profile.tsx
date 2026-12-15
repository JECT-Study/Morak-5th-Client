"use client";

import Image from "next/image";
import { Link as LinkIcon } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { INTERESTS } from "@/features/onboarding/profile";
import type { UserProfile } from "@/features/profile/types";
import { useMedalCatalog, useMemberRecord, useUserMedals } from "@/features/records/use-records";
import { ApiError, request } from "@/shared/api/client";
import AppHeader from "@/shared/layout/app-header";
import { Avatar } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { Spinner } from "@/shared/ui/spinner";
import { medalStatus } from "../member-medal-status";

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
  const record = useMemberRecord(viewerId, challengeId, targetId);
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
          className="bg-background-primary max-w-app fixed inset-0 z-50 mx-auto overflow-y-auto outline-none"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            restoreFocus();
          }}
        >
          <Dialog.Title className="sr-only">프로필</Dialog.Title>
          <Dialog.Description className="sr-only">팀원 프로필과 기록</Dialog.Description>
          <AppHeader title="프로필" nested borderless onBack={onClose} />
          {record.isPending ? (
            <Spinner label="팀원 기록 불러오는 중" />
          ) : record.isError ? (
            <div className="flex flex-col items-center gap-4 p-8">
              <p role="alert">
                {record.error instanceof ApiError && record.error.code === "ACCOUNT_CHANGED"
                  ? "계정이 변경됐어요. 화면을 새로고침해 주세요."
                  : record.error instanceof ApiError && record.error.status === 403
                    ? "참여 확정된 팀원만 기록을 볼 수 있어요."
                    : "팀원 기록을 불러오지 못했어요."}
              </p>
              <Button
                variant="outline"
                onClick={() =>
                  record.error instanceof ApiError && record.error.code === "ACCOUNT_CHANGED"
                    ? window.location.reload()
                    : void record.refetch()
                }
              >
                {record.error instanceof ApiError && record.error.code === "ACCOUNT_CHANGED"
                  ? "화면 새로고침"
                  : "다시 시도"}
              </Button>
            </div>
          ) : (
            <ProfileContent viewerId={viewerId} targetId={targetId} record={record.data} />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ProfileContent({
  viewerId,
  targetId,
  record,
}: {
  viewerId: number;
  targetId: number;
  record: NonNullable<ReturnType<typeof useMemberRecord>["data"]>;
}) {
  const profile = useQuery({
    queryKey: ["chat-member-profile", viewerId, targetId],
    queryFn: ({ signal }) =>
      request<UserProfile>(`/api/users/${targetId}`, {
        signal,
        headers: { "x-morak-user-id": String(viewerId) },
      }),
    staleTime: 0,
    gcTime: 0,
  });
  const [tab, setTab] = useState<"record" | "medal">("record");
  if (profile.isPending) return <Spinner label="프로필 불러오는 중" />;
  if (profile.isError)
    return (
      <div className="flex flex-col items-center gap-4 p-8">
        <p role="alert">프로필을 불러오지 못했어요.</p>
        <Button variant="outline" onClick={() => void profile.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  const data = profile.data;
  return (
    <main>
      <section className="flex flex-col gap-6 p-4" aria-label="프로필 정보">
        <div className="flex items-center gap-4">
          <Avatar imageUrl={data.profileImageUrl} className="!rounded-16 size-14" />
          <div>
            <p className="text-title-3 font-title text-fg-primary">{data.nickname}</p>
            <p className="text-body-xs text-fg-tertiary">
              관심 분야 :{" "}
              {data.interests
                .map((value) => INTERESTS.find((item) => item.value === value)?.label ?? value)
                .join(" · ")}
            </p>
          </div>
        </div>
        {data.bio && (
          <div>
            <p className="text-label-sm text-fg-primary">한줄 소개</p>
            <p className="text-body-xs text-fg-secondary">{data.bio}</p>
          </div>
        )}
        {data.profileLinkUrl && (
          <a
            className="border-line-subtle rounded-max text-label-xs text-fg-secondary flex w-fit max-w-full items-center gap-1 border px-3 py-2"
            href={data.profileLinkUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <LinkIcon className="size-4 shrink-0" />
            <span className="truncate">{data.profileLinkUrl}</span>
          </a>
        )}
      </section>
      <div role="tablist" aria-label="프로필 탭" className="border-line-subtle flex border-b px-4">
        {(
          [
            ["record", "기록현황"],
            ["medal", "메달"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`text-title-0 font-title h-12 flex-1 ${tab === key ? "border-line-focus text-fg-primary border-b-2" : "text-fg-tertiary"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "record" ? (
        <section className="p-4">
          <h2 className="text-title-1 font-title text-fg-primary">개인 인증 현황</h2>
          <div className="flex flex-col items-center gap-5 py-8">
            <Image src="/images/chat-profile-flame.svg" width={153} height={104} alt="" />
            <div className="flex w-full items-center justify-center gap-3">
              <div className="bg-surface-tertiary h-2 w-51 overflow-hidden rounded-full">
                <div
                  className="bg-surface-brand h-full rounded-full"
                  style={{ width: `${Math.max(0, Math.min(100, record.certificationRate ?? 0))}%` }}
                />
              </div>
              <span className="text-title-2 font-title text-fg-brand">
                {record.certificationRate === null ? "기록 없음" : `${record.certificationRate}%`}
              </span>
            </div>
          </div>
          <dl className="bg-surface-secondary rounded-16 grid grid-cols-3 p-4 text-center">
            {[
              [record.approvedCount, "인증 완료"],
              [`${record.currentStreak}일`, "연속 인증"],
              [`${record.weeklyCount}회`, "이번주 인증"],
            ].map(([value, label]) => (
              <div key={label}>
                <dd className="text-title-2 font-title text-fg-primary">{value}</dd>
                <dt className="text-label-sm text-fg-secondary">{label}</dt>
              </div>
            ))}
          </dl>
        </section>
      ) : (
        <Medals viewerId={viewerId} targetId={targetId} />
      )}
    </main>
  );
}

function Medals({ viewerId, targetId }: { viewerId: number; targetId: number }) {
  const earned = useUserMedals(viewerId, targetId);
  const catalog = useMedalCatalog(viewerId);
  if (earned.isPending || catalog.isPending) return <Spinner label="메달 불러오는 중" />;
  if (earned.isError || catalog.isError)
    return (
      <div className="flex flex-col items-center gap-4 p-8">
        <p role="alert">메달을 불러오지 못했어요.</p>
        <Button
          variant="outline"
          onClick={() => {
            void earned.refetch();
            void catalog.refetch();
          }}
        >
          다시 시도
        </Button>
      </div>
    );
  const codes = new Map(earned.data.medals.map((medal) => [medal.code, medal]));
  return (
    <section className="p-4">
      <h2 className="text-title-1 font-title text-fg-primary">
        확인된 획득 메달 <span className="text-fg-tertiary">{codes.size}</span>
      </h2>
      <p className="text-body-xs text-fg-tertiary mt-2">
        종류별 최고 레벨만 표시돼요. 다른 레벨의 획득 여부는 확인할 수 없어요.
      </p>
      <ul className="mt-4 grid grid-cols-3 gap-x-1 gap-y-2">
        {catalog.data.categories.flatMap((category) =>
          category.medals.map((medal) => {
            const match = codes.get(medal.code);
            const uncertain =
              medalStatus(medal, category.category, earned.data.medals) === "unknown";
            return (
              <li
                key={medal.code}
                className="flex min-h-39 flex-col items-center gap-2 text-center"
              >
                <div className="bg-surface-tertiary rounded-24 flex size-24 items-center justify-center">
                  {match?.iconUrl ? (
                    <Image src={match.iconUrl} width={80} height={80} alt="" unoptimized />
                  ) : match ? (
                    <span className="text-label-sm text-fg-primary">획득</span>
                  ) : uncertain ? (
                    <span className="text-label-sm text-fg-tertiary">확인 불가</span>
                  ) : (
                    <Image src="/images/chat-profile-lock.svg" width={34} height={34} alt="" />
                  )}
                </div>
                <span className="text-body-sm text-fg-tertiary">{match?.name ?? "???"}</span>
                <span className="sr-only">
                  {match ? "획득" : uncertain ? "획득 여부 확인 불가" : "잠금"}
                </span>
              </li>
            );
          }),
        )}
      </ul>
    </section>
  );
}
