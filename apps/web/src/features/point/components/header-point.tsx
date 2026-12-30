"use client";

import Image from "next/image";
import Link from "next/link";

import { useChatIdentity } from "@/features/chat/use-chat-list";
import { useWoodBalance } from "@/features/records/use-records";

import { usePointLedger } from "../use-point-ledger";

/** 마이페이지 헤더 잔액(Figma `4206:21754`, `4220:22621`). 장작은 0이어도 표시한다(12/30 오너 결정). 누르면 포인트 내역으로 간다. */
export default function HeaderPoint() {
  // 본문이 계정을 확인하므로 같은 요청을 다시 시작하지 않는다. 비로그인이면 잔액을 부르지 않는다.
  const identity = useChatIdentity(false);
  if (!identity.isFetchedAfterMount || identity.isError || !identity.data) return null;
  return <Balances userId={identity.data.userId} />;
}

function Balances({ userId }: { userId: number }) {
  const points = usePointLedger();
  const wood = useWoodBalance(userId);
  return (
    // 묶음은 시안대로 32px이고, 누르는 영역만 헤더 높이(48px)로 넓힌다.
    <Link
      href="/my/points"
      className="group mr-1 flex h-12 items-center focus-visible:outline-none max-[350px]:mr-0"
    >
      <span className="bg-surface-brand-subtle rounded-max text-label-sm font-title text-fg-neutral group-focus-visible:ring-line-focus flex h-8 items-center gap-2 px-2.5 group-focus-visible:ring-2 max-[350px]:gap-1 max-[350px]:px-1">
        <span className="flex items-center gap-1">
          <Image src="/images/grapic-point.svg" alt="" width={16} height={16} />
          <span className="sr-only">보유 포인트</span>
          {points.data?.pages[0].balance.toLocaleString("ko-KR") ?? "-"}
        </span>
        <span aria-hidden="true" className="bg-icon-default h-3 w-px" />
        <span className="flex items-center gap-1">
          <Image src="/images/icon-wood.svg" alt="" width={16} height={16} />
          <span className="sr-only">보유 장작</span>
          {wood.isSuccess ? wood.data.balance.toLocaleString("ko-KR") : "-"}
        </span>
      </span>
      <span className="sr-only">포인트 내역 보기</span>
    </Link>
  );
}
