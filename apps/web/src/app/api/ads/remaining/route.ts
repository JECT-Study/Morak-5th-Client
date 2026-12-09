import type { AdRemaining } from "@/features/ad/types";
import { backendFetch, toRouteResponse } from "@/shared/api/backend";

/**
 * 오늘(KST) 광고 보상을 더 받을 수 있는 횟수(GET /ads/remaining).
 * 조회만 하며 시청 토큰을 발급하거나 횟수를 차감하지 않는다.
 */
export async function GET() {
  return toRouteResponse(await backendFetch<AdRemaining>("/ads/remaining"));
}
