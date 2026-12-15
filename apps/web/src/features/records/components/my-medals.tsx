"use client";

import Image from "next/image";
import { Button } from "@/shared/ui/button";
import { LoadingState } from "@/shared/ui/spinner";
import { useMyMedals } from "../use-records";
import { AccountGate } from "./account-gate";

export default function MyMedalsScreen() {
  return <AccountGate>{(userId) => <MyMedals key={userId} userId={userId} />}</AccountGate>;
}

function MyMedals({ userId }: { userId: number }) {
  const query = useMyMedals(userId);
  if (query.isPending) return <LoadingState label="메달 불러오는 중" />;
  if (query.isError)
    return (
      <main className="flex flex-col items-center gap-4 p-8">
        <p>메달을 불러오지 못했어요.</p>
        <Button variant="outline" onClick={() => void query.refetch()}>
          다시 시도
        </Button>
      </main>
    );
  return (
    <main className="flex flex-col gap-4 p-4">
      <p className="text-title-1 text-fg-primary">획득한 메달 {query.data.earnedCount}개</p>
      <ul className="grid grid-cols-2 gap-3">
        {query.data.medals.map((medal) => (
          <li
            key={medal.code}
            className="bg-surface-secondary rounded-16 flex flex-col items-center gap-1 p-4 text-center"
          >
            {medal.iconUrl && medal.earned ? (
              <Image src={medal.iconUrl} width={48} height={48} alt="" unoptimized />
            ) : (
              <span aria-hidden className="bg-surface-tertiary size-12 rounded-full" />
            )}
            <span className="text-label-md text-fg-primary">
              {medal.name} {medal.level}단계
            </span>
            <span className="text-body-xs text-fg-secondary">{medal.description}</span>
            <span className="text-body-xs text-fg-tertiary">
              {medal.earned ? "획득" : "미획득"}
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
