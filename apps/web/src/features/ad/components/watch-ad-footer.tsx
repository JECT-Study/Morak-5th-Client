"use client";

import { useHaptic } from "@/shared/native/use-haptic";
import { useRewardedAd } from "@/shared/native/use-rewarded-ad";
import { Button } from "@/shared/ui/button";

import { AdRewardFlow } from "./ad-reward-flow";

/**
 * 포인트 내역 하단 고정 [광고 보고 500P 받기 · 오늘 N/5회](Figma Footer `4345:24505`).
 * 앱에서 광고를 볼 수 있을 때만 보인다(브라우저·예전 앱에서는 숨김).
 * 포인트는 광고를 끝까지 본 뒤 서버가 확인해서 지급하고, 이 버튼은 결과만 알려준다.
 */
export default function WatchAdFooter() {
  const { available } = useRewardedAd();
  const haptic = useHaptic();
  if (!available) return null;
  return (
    <div className="bg-background-primary sticky bottom-0 flex flex-col gap-2 px-4 pt-5 pb-[calc(var(--safe-area-bottom)+20px)]">
      <AdRewardFlow onRewarded={() => haptic("success")}>
        {(open, { pending, label, ariaLabel }) => (
          <Button fullWidth disabled={pending} aria-label={ariaLabel} onClick={open}>
            {label}
          </Button>
        )}
      </AdRewardFlow>
    </div>
  );
}
