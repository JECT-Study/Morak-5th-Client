import { useQuery } from "@tanstack/react-query";

import { request } from "@/shared/api/client";

import type { AdRemaining } from "./types";

export const AD_REMAINING_QUERY_KEY = ["ads", "remaining"] as const;

/**
 * 오늘 남은 광고 보상 횟수. 광고를 볼 수 있는 환경(enabled)에서만 조회한다.
 * 광고 시청이 끝나면 useRewardedAd가 무효화한다.
 */
export const useAdRemaining = (enabled: boolean) =>
  useQuery({
    queryKey: AD_REMAINING_QUERY_KEY,
    queryFn: () => request<AdRemaining>("/api/ads/remaining"),
    enabled,
  });
