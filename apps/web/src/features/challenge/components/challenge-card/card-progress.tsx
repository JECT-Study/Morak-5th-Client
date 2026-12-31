import Image from "next/image";

type CardProgressProps = {
  /** 1부터 시작하는 현재 일차. 시작 전이면 null(0일차) */
  currentDay: number | null;
  totalDays: number;
};

/**
 * 카드 진행 바(Figma Progress `5518:38887`): 오른쪽 끝의 모락이, "N일차 / M일", 8px 막대.
 * 모락이(46px)는 아래 29px이 글자 줄과 겹치고, 발은 막대 뒤에 가려진다.
 */
export default function CardProgress({ currentDay, totalDays }: CardProgressProps) {
  const day = currentDay ?? 0;
  const progress = Math.min(day / totalDays, 1);

  return (
    <div className="flex flex-col items-end">
      {/* 그림(50×54)이 46px 칸 밖으로 그림자만큼 넘친다(시안 inset -4.29%·-4.64%·-16.45%). */}
      <div className="relative -mb-[29px] size-[46px]">
        <Image
          src="/images/morak-progress.svg"
          alt=""
          width={50}
          height={54}
          className="absolute top-0 -left-[2px] max-w-none"
        />
      </div>
      <div className="relative flex w-full flex-col gap-1">
        <p className="text-body-md font-title text-fg-neutral">
          {day}일차 / {totalDays}일
        </p>
        <div
          role="progressbar"
          aria-label="챌린지 진행률"
          aria-valuemin={0}
          aria-valuemax={totalDays}
          aria-valuenow={day}
          className="bg-surface-secondary h-2 overflow-hidden rounded-full"
        >
          <div
            className="from-primary-500 to-challenge-progress h-full rounded-full bg-linear-to-r"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
