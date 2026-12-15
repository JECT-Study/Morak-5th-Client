"use client";

import { AccountGate } from "@/features/records/components/account-gate";
import { ApiError } from "@/shared/api/client";
import AppHeader from "@/shared/layout/app-header";
import { LoadingState } from "@/shared/ui/spinner";
import { Button } from "@/shared/ui/button";
import { useCertificationDetail } from "../use-certification-detail";
import { useMyCertificationRecord } from "../use-my-certification-record";
import { isTemporaryCertificationError } from "../retry-certification-query";
import type { CertificationDetail } from "../types";

type Props = { challengeId: string; certificationId?: string; date?: string };
const shortDate = (date: string) => {
  const [, month, day] = date.split("-").map(Number);
  return `${month}/${day}`;
};
const formatTime = (value: string, time: boolean) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
    ...(time ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" as const } : {}),
  }).formatToParts(new Date(value));
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get("month")}/${get("day")}${time ? ` ${get("hour")}:${get("minute")}` : ""}`;
};

export function CertificationDetailScreen(props: Props) {
  return (
    <AccountGate>
      {(userId) =>
        props.certificationId ? (
          <DetailBody
            userId={userId}
            challengeId={props.challengeId}
            certificationId={props.certificationId}
          />
        ) : (
          <UnsubmittedBody
            userId={userId}
            challengeId={props.challengeId}
            date={props.date ?? ""}
          />
        )
      }
    </AccountGate>
  );
}
function DetailBody({
  userId,
  challengeId,
  certificationId,
}: {
  userId: number;
  challengeId: string;
  certificationId: string;
}) {
  const query = useCertificationDetail(userId, challengeId, certificationId);
  if (query.isPending) return <LoadingState label="인증 기록을 불러오는 중" />;
  if (query.isError) return <ErrorState error={query.error} retry={() => void query.refetch()} />;
  return <DetailView date={query.data.certDate} detail={query.data} />;
}
function UnsubmittedBody({
  userId,
  challengeId,
  date,
}: {
  userId: number;
  challengeId: string;
  date: string;
}) {
  const query = useMyCertificationRecord(userId, challengeId);
  if (query.isPending) return <LoadingState label="인증 기록을 불러오는 중" />;
  if (query.isError) return <ErrorState error={query.error} retry={() => void query.refetch()} />;
  const day = query.data.days.find(
    (item) =>
      item.certDate === date &&
      item.certificationId === null &&
      (item.status === "FAILED" || item.status === "NOT_SUBMITTED"),
  );
  if (!day) return <ErrorState />;
  return <DetailView date={day.certDate} />;
}
function ErrorState({ error, retry }: { error?: unknown; retry?: () => void }) {
  const accountChanged = error instanceof ApiError && error.code === "ACCOUNT_CHANGED";
  const denied = error instanceof ApiError && error.status === 403 && !accountChanged;
  const temporary = error != null && isTemporaryCertificationError(error);
  return (
    <>
      <AppHeader nested centered title="인증 상세" />
      <main className="flex flex-1 flex-col items-center gap-4 p-8">
        <p role="alert">
          {accountChanged
            ? "계정이 변경됐어요. 화면을 다시 열어 주세요."
            : denied
              ? "참여한 챌린지의 인증 기록만 볼 수 있어요."
              : "인증 기록을 불러오지 못했어요."}
        </p>
        {temporary && (
          <Button variant="outline" onClick={retry}>
            다시 시도
          </Button>
        )}
      </main>
    </>
  );
}
function DetailView({ date, detail }: { date: string; detail?: CertificationDetail }) {
  const status = detail?.status;
  const label =
    status === "PENDING"
      ? "검수 중"
      : status === "APPROVED" || status === "AUTO_APPROVED"
        ? "성공"
        : status === "REJECTED"
          ? "실패 · 거절"
          : !detail || status === "FAILED"
            ? "실패 · 미제출"
            : null;
  const color =
    status === "PENDING"
      ? "text-fg-info"
      : status === "APPROVED" || status === "AUTO_APPROVED"
        ? "text-success"
        : "text-danger";
  const judge = detail?.judge?.role === "ADMIN" ? "운영진" : detail?.judge?.nickname;
  return (
    <>
      <AppHeader
        nested
        centered
        borderless
        title={`${shortDate(date)} 인증 상세`}
        backIcon={
          <svg aria-hidden viewBox="0 0 24 24" fill="none" className="text-fg-neutral">
            <path
              d="M15 19.92L8.48 13.4C7.71 12.63 7.71 11.37 8.48 10.6L15 4.08"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeMiterlimit="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        }
      />
      <main className="flex flex-col gap-3 px-4 pt-5 pb-8">
        {detail?.imageUrl && (
          <img
            src={detail.imageUrl}
            alt={`${shortDate(date)} 인증 사진`}
            className="rounded-12 aspect-[343/460] w-full object-cover"
          />
        )}
        <div className="flex flex-col gap-4">
          {detail?.submittedAt && (
            <p className="text-body-xs font-body-normal text-fg-neutral">
              제출 {formatTime(detail.submittedAt, true)}
              {detail.judgedAt && (
                <>
                  {" "}
                  · 판정 {formatTime(detail.judgedAt, false)}
                  {judge && ` ${judge}`}
                </>
              )}
            </p>
          )}
          <div className="flex w-[161px] max-w-full flex-col gap-1">
            {label && <p className={`text-title-0 font-title ${color}`}>{label}</p>}
            {status === "PENDING" && (
              <p className="text-body-sm font-body-normal text-fg-neutral">내일 판정 예정이에요.</p>
            )}
            {status === "REJECTED" && detail?.rejectReason && (
              <p className="text-body-sm font-body-normal text-fg-neutral text-center">
                사유 : {detail.rejectReason}
              </p>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
