import type { HomeBanner } from "@/features/home/types";
import { backendFetch, toRouteResponse } from "@/shared/api/backend";

/** 홈 알림 칸에 보일 하나(GET /users/me/home-banner). 해당하는 것이 없으면 type이 BROWSE다. */
export async function GET() {
  return toRouteResponse(await backendFetch<HomeBanner>("/users/me/home-banner"));
}
