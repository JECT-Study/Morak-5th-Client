"use client";

import { CirclePlay } from "lucide-react";
import { useState } from "react";

import { useHaptic } from "@/shared/native/use-haptic";
import { useRewardedAd } from "@/shared/native/use-rewarded-ad";
import { Button } from "@/shared/ui/button";

import { toRewardErrorMessage, toRewardMessage } from "../messages";

/**
 * 광고 보고 포인트 받기. 앱에서 광고를 볼 수 있을 때만 보인다(브라우저·예전 앱에서는 숨김).
 * 포인트는 광고를 끝까지 본 뒤 서버가 확인해서 지급하고, 이 카드는 결과만 알려준다.
 * 시안이 없어 기존 토큰으로 임시 구성했다.
 */
export default function WatchAdCard() {
  const { available, show, isPending } = useRewardedAd();
  const haptic = useHaptic();
  const [message, setMessage] = useState<string | null>(null);

  if (!available) return null;

  const onClick = async () => {
    setMessage(null);
    try {
      const result = await show();
      setMessage(toRewardMessage(result));
      if (result.status === "rewarded") haptic("success");
    } catch (error) {
      setMessage(toRewardErrorMessage(error));
    }
  };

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
      <Button variant="subtle" size="md" fullWidth disabled={isPending} onClick={onClick}>
        {isPending ? "광고를 준비하고 있어요" : "광고 보고 받기"}
      </Button>
      {message && (
        <p role="status" className="text-label-md font-label-normal text-fg-secondary">
          {message}
        </p>
      )}
    </section>
  );
}
