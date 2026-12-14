"use client";

import { AccountGate } from "@/features/records/components/account-gate";
import AppHeader from "@/shared/layout/app-header";
import { Spinner } from "@/shared/ui/spinner";
import { Button } from "@/shared/ui/button";
import { useCertificationDetail } from "../use-certification-detail";
import { useMyCertificationRecord } from "../use-my-certification-record";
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
  if (query.isPending) return <Spinner label="인증 기록을 불러오는 중" />;
  if (query.isError) return <ErrorState retry={() => void query.refetch()} />;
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
  if (query.isPending) return <Spinner label="인증 기록을 불러오는 중" />;
  if (query.isError) return <ErrorState retry={() => void query.refetch()} />;
  const day = query.data.days.find(
    (item) =>
      item.certDate === date &&
      item.certificationId === null &&
      (item.status === "FAILED" || item.status === "NOT_SUBMITTED"),
  );
  if (!day) return <ErrorState retry={() => void query.refetch()} />;
  return <DetailView date={day.certDate} />;
}
function ErrorState({ retry }: { retry: () => void }) {
  return (
    <>
      <AppHeader nested centered title="인증 상세" />
      <main className="flex flex-1 flex-col items-center gap-4 p-8">
        <p role="alert">인증 기록을 불러오지 못했어요.</p>
        <Button variant="outline" onClick={retry}>
          다시 시도
        </Button>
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
      <AppHeader nested centered title={`${shortDate(date)} 인증 상세`} />
      <main className="px-4 pt-2 pb-8">
        {detail?.imageUrl && (
          <img
            src={detail.imageUrl}
            alt=""
            className="rounded-12 aspect-[343/460] w-full object-cover"
          />
        )}
        {detail?.submittedAt && (
          <p className="text-body-xs text-fg-secondary mt-4">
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
        {label && <p className={`text-title-0 font-title mt-4 ${color}`}>{label}</p>}
        {status === "REJECTED" && detail?.rejectReason && (
          <p className="text-body-sm text-fg-neutral mt-1">사유 : {detail.rejectReason}</p>
        )}
      </main>
    </>
  );
}
