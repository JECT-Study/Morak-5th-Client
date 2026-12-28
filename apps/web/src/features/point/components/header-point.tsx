"use client";

import Image from "next/image";

import { useChatIdentity } from "@/features/chat/use-chat-list";

import { usePointLedger } from "../use-point-ledger";

/** 마이페이지 헤더의 포인트 잔액(Figma `4206:21754`). 시안의 장작은 숨기기로 해 포인트만 보인다. */
export default function HeaderPoint() {
  // 본문이 계정을 확인하므로 같은 요청을 다시 시작하지 않는다. 비로그인이면 잔액을 부르지 않는다.
  const identity = useChatIdentity(false);
  if (!identity.isFetchedAfterMount || identity.isError || !identity.data) return null;
  return <PointBalance />;
}

function PointBalance() {
  const { data } = usePointLedger();
  if (!data) return null;
  return (
    <p className="bg-surface-selected rounded-max text-label-sm font-title text-fg-primary flex h-8 items-center gap-1 px-2.5">
      <Image src="/images/grapic-point.svg" alt="" width={16} height={16} />
      <span className="sr-only">보유 포인트</span>
      {data.pages[0].balance.toLocaleString("ko-KR")}
    </p>
  );
}
