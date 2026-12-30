"use client";

import { useMyInfo } from "@/features/auth/use-my-info";
import { usePendingApplications } from "@/features/challenge/use-pending-applications";
import { formatPoint } from "@/features/point/format";
import { usePointLedger } from "@/features/point/use-point-ledger";
import { useWoodBalance } from "@/features/records/use-records";
import { Skeleton } from "@/shared/ui/skeleton";

/** 탈퇴하면 소멸하는 사용 가능한 포인트. 신청에 건 포인트는 서버 잔액에서 이미 빠져 있다. */
export function PointAmount() {
  const { data, isError } = usePointLedger(true);
  return <Amount isError={isError} text={data && formatPoint(data.pages[0].balance)} />;
}

/** 승인 대기 신청에 사용 중인 포인트 합. */
export function PendingPointAmount() {
  const { data, isError } = usePendingApplications();
  return (
    <Amount
      isError={isError}
      text={data && formatPoint(data.reduce((sum, item) => sum + item.pointAmount, 0))}
    />
  );
}

export function WoodAmount() {
  const { data, isError } = useMyInfo();
  if (!data) return <Amount isError={isError} />;
  return <WoodBalance userId={data.userId} />;
}

function WoodBalance({ userId }: { userId: number }) {
  const { data, isError } = useWoodBalance(userId);
  return <Amount isError={isError} text={data && `${data.balance.toLocaleString("ko-KR")}장작`} />;
}

/** 다시 받는 데 실패하면 예전 값 대신 실패 문구를 보인다. */
function Amount({ isError, text }: { isError: boolean; text?: string }) {
  if (isError) return <span className="whitespace-nowrap">불러오지 못했어요</span>;
  if (text) return <strong className="whitespace-nowrap">{text}</strong>;
  return (
    <>
      <span className="sr-only">불러오는 중</span>
      <Skeleton className="h-6 w-20" />
    </>
  );
}
