"use client";

import { Button } from "@/shared/ui/button";
import { LoadingState } from "@/shared/ui/spinner";
import { useMyMedals } from "../use-records";
import { AccountGate } from "./account-gate";
import { MedalTile } from "./medal-tile";

/** 획득 메달 상세(Figma `4002:23539`, 없음 `4002:23660`). 전체 메달을 서버 순서대로 보이고 못 받은 메달은 잠근다. */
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

  const { earnedCount, medals } = query.data;
  if (earnedCount === 0)
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-[5px] p-4 text-center break-keep">
        <p className="text-title-1 font-title text-fg-primary">아직 획득한 메달이 없어요.</p>
        <p className="text-body-lg font-body-normal text-fg-secondary">
          작은 실천을 쌓아 첫 메달을 모아보세요.
        </p>
      </main>
    );

  return (
    <main className="flex flex-col gap-6 px-4 pt-6 pb-[calc(var(--safe-area-bottom)+16px)]">
      <h2 className="text-title-2 font-title text-fg-primary">
        메달 획득 <span className="text-fg-brand">{earnedCount}</span>
      </h2>
      <ul className="grid grid-cols-3 gap-x-6 gap-y-4">
        {medals.map((medal) => (
          <MedalTile key={medal.code} medal={medal.earned ? medal : null} />
        ))}
      </ul>
    </main>
  );
}
