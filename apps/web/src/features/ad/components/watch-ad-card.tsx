"use client";

import { CirclePlay } from "lucide-react";
import { useHaptic } from "@/shared/native/use-haptic";
import { useRewardedAd } from "@/shared/native/use-rewarded-ad";
import { Button } from "@/shared/ui/button";

import { AdRewardFlow } from "./ad-reward-flow";

/**
 * 광고 보고 포인트 받기. 앱에서 광고를 볼 수 있을 때만 보인다(브라우저·예전 앱에서는 숨김).
 * 포인트는 광고를 끝까지 본 뒤 서버가 확인해서 지급하고, 이 카드는 결과만 알려준다.
 */
export default function WatchAdCard() {
  const { available } = useRewardedAd();
  const haptic = useHaptic();
  if (!available) return null;
  return (
    <section className="bg-surface-primary rounded-12 flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <CirclePlay aria-hidden className="text-icon-brand size-6 shrink-0" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-label-lg font-label-strong text-fg-primary">광고 보고 포인트 받기</h2>
          <p className="text-body-sm font-body-normal text-fg-secondary">
            광고를 끝까지 보면 포인트를 받아요. 하루에 받을 수 있는 횟수가 정해져 있어요.
          </p>
        </div>
      </div>
      <AdRewardFlow onRewarded={() => haptic("success")}>
        {(open, { pending, label, ariaLabel, exhausted, hint }) => (
          <>
            <Button
              variant="subtle"
              size="md"
              fullWidth
              disabled={pending || exhausted}
              aria-label={ariaLabel}
              onClick={open}
            >
              {label}
            </Button>
            {exhausted && <p className="text-body-sm text-fg-tertiary">{hint}</p>}
          </>
        )}
      </AdRewardFlow>
    </section>
  );
}
