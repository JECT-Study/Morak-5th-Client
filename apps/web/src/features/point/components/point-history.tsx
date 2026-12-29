"use client";

import Image from "next/image";
import { Tabs } from "radix-ui";
import { useState } from "react";

import WatchAdFooter from "@/features/ad/components/watch-ad-footer";
import { AccountGate } from "@/features/records/components/account-gate";
import { WoodHistory } from "@/features/records/components/wood-history";
import { useWoodLedger } from "@/features/records/use-records";
import AppHeader from "@/shared/layout/app-header";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";

import { formatPointChange, formatTransactionDate, toTransactionLabel } from "../format";
import { usePointLedger } from "../use-point-ledger";

/**
 * 포인트 내역(위키 6.7, Figma `4261:35200`). 보유 포인트와 거래 내역을 최신순으로 보여 준다.
 * 광고 보고 받기는 앱에서만 하단에 고정해 보인다(WatchAdFooter).
 */
export default function PointHistory() {
  const [tab, setTab] = useState("point");
  return (
    <>
      <AppHeader nested title={tab === "wood" ? "장작 내역" : "포인트 내역"} />
      <AccountGate>
        {(userId) => <History userId={userId} key={userId} tab={tab} setTab={setTab} />}
      </AccountGate>
    </>
  );
}

function History({
  userId,
  tab,
  setTab,
}: {
  userId: number;
  tab: string;
  setTab: (value: string) => void;
}) {
  const points = usePointLedger();
  const wood = useWoodLedger(userId);
  return (
    <Tabs.Root value={tab} onValueChange={setTab} className="flex flex-1 flex-col">
      <section
        aria-label="보유 재화"
        className="bg-surface-selected rounded-16 mx-4 mt-4 mb-2 flex h-[84px] items-center px-4"
      >
        <div className="flex flex-1 flex-col gap-1">
          <h2 className="text-label-sm font-label-normal text-fg-primary">보유 포인트</h2>
          <p className="flex h-[30px] items-center gap-1">
            <Image src="/images/grapic-point.svg" alt="" width={20} height={20} />
            <span className="text-title-2-5 font-title text-fg-primary">
              {points.data ? points.data.pages[0].balance.toLocaleString("ko-KR") : "-"}
            </span>
          </p>
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <h2 className="text-label-sm font-label-normal text-fg-primary">보유 장작</h2>
          <p className="text-title-2-5 font-title text-fg-primary flex h-[30px] items-center gap-1">
            <Image src="/images/icon-wood.svg" alt="" width={20} height={20} />
            {wood.data ? wood.data.pages[0].balance.toLocaleString("ko-KR") : "-"}
          </p>
          {wood.isError && !wood.data && (
            <button
              type="button"
              onClick={() => void wood.refetch()}
              className="text-body-xs text-fg-secondary text-left underline"
            >
              다시 시도
            </button>
          )}
        </div>
      </section>
      <Tabs.List aria-label="내역 탭" className="border-line-subtle flex border-b px-4">
        {[
          ["point", "포인트"],
          ["wood", "장작"],
        ].map(([value, label]) => (
          <Tabs.Trigger
            key={value}
            value={value}
            className="text-title-0 font-title text-fg-tertiary data-[state=active]:border-line-brand data-[state=active]:text-fg-brand focus-visible:ring-line-focus h-12 flex-1 outline-none focus-visible:ring-2 focus-visible:ring-inset data-[state=active]:border-b-[2.5px]"
          >
            {label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value="point" className="flex flex-1 flex-col">
        <PointLedger />
      </Tabs.Content>
      <Tabs.Content value="wood" className="flex flex-1 flex-col">
        <WoodHistory userId={userId} showBalance={false} />
      </Tabs.Content>
    </Tabs.Root>
  );
}

function PointLedger() {
  const {
    data,
    error,
    isPending,
    refetch,
    isRefetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = usePointLedger();

  if (isPending) {
    return (
      <main
        aria-busy="true"
        aria-label="포인트 내역을 불러오는 중"
        className="flex flex-col gap-4 p-4"
      >
        <Skeleton className="rounded-12 h-24" />
        <Skeleton className="rounded-12 h-48" />
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4">
        <p className="text-body-md font-body-normal text-fg-tertiary">정보를 불러오지 못했어요.</p>
        <Button variant="outline" size="md" onClick={() => refetch()} disabled={isRefetching}>
          다시 시도
        </Button>
      </main>
    );
  }

  const transactions = data.pages.flatMap((page) => page.transactions);

  return (
    <>
      <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-6">
        <section aria-label="포인트 내역" className="flex flex-col gap-2">
          {transactions.length === 0 ? (
            <p className="text-body-md font-body-normal text-fg-tertiary py-16 text-center">
              아직 포인트 내역이 없어요.
            </p>
          ) : (
            <ul className="divide-line-subtle flex flex-col divide-y">
              {transactions.map((transaction) => (
                <li key={transaction.id} className="flex h-16 items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="text-label-md font-label-normal text-fg-primary truncate">
                      {toTransactionLabel(transaction)}
                    </span>
                    <span className="text-body-xs font-body-normal text-fg-secondary flex gap-1">
                      {transaction.challengeTitle && (
                        <>
                          <span className="truncate">{transaction.challengeTitle}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <time dateTime={transaction.createdAt} className="shrink-0">
                        {formatTransactionDate(transaction.createdAt)}
                      </time>
                    </span>
                  </div>
                  <span
                    className={`text-title-0 font-title shrink-0 ${transaction.amount > 0 ? "text-fg-brand" : "text-fg-tertiary"}`}
                  >
                    {formatPointChange(transaction.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {hasNextPage && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
              >
                {isFetchingNextPage ? <Spinner size={20} /> : "더 보기"}
              </Button>
            </div>
          )}
        </section>
      </main>

      <WatchAdFooter />
    </>
  );
}
