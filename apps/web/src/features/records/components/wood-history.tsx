"use client";

import { formatTransactionDate, formatTransactionTime } from "@/features/point/format";
import { Button } from "@/shared/ui/button";
import { LoadingState } from "@/shared/ui/spinner";
import { useWoodLedger } from "../use-records";
import { AccountGate } from "./account-gate";

const amount = (n: number) => `${n.toLocaleString("ko-KR")}개`;

export default function WoodHistoryScreen() {
  return <AccountGate>{(userId) => <WoodHistory key={userId} userId={userId} />}</AccountGate>;
}

export function WoodHistory({
  userId,
  showBalance = true,
}: {
  userId: number;
  showBalance?: boolean;
}) {
  const query = useWoodLedger(userId);
  if (query.isPending) return <LoadingState label="장작 내역 불러오는 중" />;
  if (!query.data)
    return (
      <main className="flex flex-col items-center gap-4 p-8">
        <p>장작 내역을 불러오지 못했어요.</p>
        <Button variant="outline" onClick={() => void query.refetch()}>
          다시 시도
        </Button>
      </main>
    );
  const transactions = query.data.pages.flatMap((page) => page.transactions);
  return (
    <main className={`flex flex-col gap-4 ${showBalance ? "p-4" : "px-4 pt-2 pb-4"}`}>
      {showBalance && (
        <section className="bg-surface-primary rounded-12 p-4">
          <h2 className="text-label-md text-fg-tertiary">보유 장작</h2>
          <p className="text-title-2 text-fg-primary">{amount(query.data.pages[0].balance)}</p>
        </section>
      )}
      <section aria-label="장작 내역">
        {transactions.length === 0 ? (
          <p className="text-fg-tertiary py-16 text-center">아직 장작 내역이 없어요.</p>
        ) : (
          <ul
            className={
              showBalance
                ? "bg-surface-primary rounded-12 divide-line-subtle divide-y px-4"
                : "divide-line-subtle divide-y"
            }
          >
            {transactions.map((item) => (
              <li
                key={item.id}
                className={
                  showBalance
                    ? "flex justify-between gap-3 py-3"
                    : "flex h-16 items-center justify-between gap-3"
                }
              >
                <div className={showBalance ? "flex flex-col" : "flex min-w-0 flex-col gap-1"}>
                  <span
                    className={
                      showBalance
                        ? "text-label-lg text-fg-primary"
                        : "text-label-md font-label-normal text-fg-primary"
                    }
                  >
                    {item.type === "SETTLE" ? "챌린지 정산" : "장작 변동"}
                  </span>
                  {showBalance && item.challengeTitle && (
                    <span className="text-body-sm text-fg-secondary">{item.challengeTitle}</span>
                  )}
                  {showBalance ? (
                    <time dateTime={item.createdAt} className="text-body-xs text-fg-tertiary">
                      {formatTransactionTime(item.createdAt)}
                    </time>
                  ) : (
                    <span className="text-body-xs text-fg-secondary flex gap-1">
                      {item.challengeTitle && (
                        <>
                          <span className="truncate">{item.challengeTitle}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <time dateTime={item.createdAt} className="shrink-0">
                        {formatTransactionDate(item.createdAt)}
                      </time>
                    </span>
                  )}
                </div>
                <div className={showBalance ? "text-right" : "shrink-0 text-right"}>
                  <p
                    className={
                      showBalance
                        ? "text-label-lg text-fg-primary"
                        : `text-title-0 font-title ${item.amount > 0 ? "text-fg-brand" : "text-fg-tertiary"}`
                    }
                  >
                    {item.amount > 0 ? "+" : ""}
                    {amount(item.amount)}
                  </p>
                  {showBalance && (
                    <p className="text-body-xs text-fg-tertiary">
                      잔액 {amount(item.balanceAfter)}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {query.isFetchNextPageError && (
          <p role="alert" className="text-fg-tertiary">
            이전 내역을 불러오지 못했어요.
          </p>
        )}
        {query.hasNextPage && (
          <Button
            variant="outline"
            onClick={() => void query.fetchNextPage()}
            disabled={query.isFetchingNextPage}
          >
            {query.isFetchingNextPage ? "불러오는 중" : "더 보기"}
          </Button>
        )}
      </section>
    </main>
  );
}
