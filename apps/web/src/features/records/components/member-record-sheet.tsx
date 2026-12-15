"use client";

import Image from "next/image";
import { useState } from "react";
import { ApiError } from "@/shared/api/client";
import { Avatar } from "@/shared/ui/avatar";
import BottomSheet from "@/shared/ui/bottom-sheet";
import { Button } from "@/shared/ui/button";
import { LoadingState } from "@/shared/ui/spinner";
import { CloseIcon } from "@/shared/ui/icons";
import { useMemberRecord } from "../use-records";

export function MemberRecordSheet({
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
  const query = useMemberRecord(viewerId, challengeId, targetId);
  const accountChanged = query.error instanceof ApiError && query.error.code === "ACCOUNT_CHANGED";
  const message = accountChanged
    ? "계정이 변경됐어요. 화면을 새로고침해 주세요."
    : query.error instanceof ApiError && query.error.status === 403
      ? "참여 확정된 팀원만 기록을 볼 수 있어요."
      : query.error instanceof ApiError && query.error.status === 404
        ? "팀원 기록을 찾을 수 없어요."
        : "팀원 기록을 불러오지 못했어요.";
  return (
    <BottomSheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="팀원 기록"
      action={
        <button type="button" aria-label="닫기" onClick={onClose}>
          <CloseIcon aria-hidden className="size-6" />
        </button>
      }
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        restoreFocus();
      }}
    >
      {query.isPending ? (
        <LoadingState label="팀원 기록 불러오는 중" />
      ) : query.isError ? (
        <div className="flex flex-col items-center gap-3">
          <p role="alert">{message}</p>
          <Button
            variant="outline"
            onClick={() => (accountChanged ? window.location.reload() : void query.refetch())}
          >
            {accountChanged ? "화면 새로고침" : "다시 시도"}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Avatar imageUrl={query.data.profileImageUrl} className="size-12" />
            <p className="text-title-1 text-fg-primary">{query.data.nickname}</p>
          </div>
          <dl className="bg-surface-secondary rounded-12 grid grid-cols-2 gap-3 p-4">
            <div>
              <dt>개인 인증률</dt>
              <dd>
                {query.data.certificationRate === null
                  ? "기록 없음"
                  : `${query.data.certificationRate}%`}
              </dd>
            </div>
            <div>
              <dt>인증 완료</dt>
              <dd>
                {query.data.approvedCount} / {query.data.totalCount}일
              </dd>
            </div>
            <div>
              <dt>연속 인증</dt>
              <dd>{query.data.currentStreak}일</dd>
            </div>
            <div>
              <dt>이번 주 인증</dt>
              <dd>{query.data.weeklyCount}회</dd>
            </div>
          </dl>
          <section>
            <h3 className="text-title-1 text-fg-primary">최근 승인 사진</h3>
            {query.data.recent.length === 0 ? (
              <p className="text-fg-tertiary py-4">승인된 사진이 없어요.</p>
            ) : (
              <ul className="grid grid-cols-3 gap-2 pt-2">
                {query.data.recent.map((photo) => (
                  <li key={photo.certificationId}>
                    <RecentPhoto
                      key={`${photo.certificationId}:${query.dataUpdatedAt}`}
                      url={photo.imageUrl}
                      date={photo.certDate}
                    />
                    <time className="text-body-xs text-fg-tertiary">{photo.certDate}</time>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className="text-label-sm text-fg-secondary mt-2 underline"
              onClick={() => void query.refetch()}
            >
              사진 새로고침
            </button>
          </section>
        </div>
      )}
    </BottomSheet>
  );
}

function RecentPhoto({ url, date }: { url: string | null; date: string }) {
  const [failed, setFailed] = useState(false);
  return url && !failed ? (
    <Image
      src={url}
      alt={`${date} 인증 사진`}
      width={120}
      height={120}
      unoptimized
      onError={() => setFailed(true)}
      className="rounded-12 aspect-square w-full object-cover"
    />
  ) : (
    <div className="bg-surface-secondary text-fg-tertiary rounded-12 flex aspect-square items-center justify-center text-center">
      사진을 불러올 수 없어요.
    </div>
  );
}
