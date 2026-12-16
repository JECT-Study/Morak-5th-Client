"use client";

import Image from "next/image";

import WatchAdFooter from "@/features/ad/components/watch-ad-footer";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";

import { formatPointChange, formatTransactionDate, toTransactionLabel } from "../format";
import { usePointLedger } from "../use-point-ledger";

/**
 * 포인트 내역(위키 6.7, Figma `4261:35200`). 보유 포인트와 거래 내역을 최신순으로 보여 준다.
 * 광고 보고 받기는 앱에서만 하단에 고정해 보인다(WatchAdFooter).
 * 시안의 보유 장작·장작 탭은 장작 화면을 숨긴 결정에 따라 넣지 않았다.
 */
export default function PointHistory() {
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

  const balance = data.pages[0].balance;
  const transactions = data.pages.flatMap((page) => page.transactions);

  return (
    <>
      <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-6">
        <section
          aria-label="보유 포인트"
          className="bg-surface-selected rounded-16 flex h-[84px] flex-col justify-center gap-1 px-4 py-3"
        >
          <h2 className="text-label-sm font-label-normal text-fg-primary">보유 포인트</h2>
          <p className="flex h-[30px] items-center gap-1">
            <Image src="/images/grapic-point.svg" alt="" width={20} height={20} />
            <span className="text-title-2-5 font-title text-fg-primary">
              {balance.toLocaleString("ko-KR")}
            </span>
          </p>
        </section>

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
                    <time
                      dateTime={transaction.createdAt}
                      className="text-body-xs font-body-normal text-fg-secondary"
                    >
                      {formatTransactionDate(transaction.createdAt)}
                    </time>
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
