import type { ChallengeActionResult } from "@/features/admin-challenge/types";
import { backendFetch, toRouteResponse } from "@/shared/api/backend";

/** 챌린지를 끝내고 정산하기(POST /admin/challenges/{id}/finish). 판정 대기 인증이 있으면 409다. */
export async function POST(
  _: Request,
  { params }: RouteContext<"/api/admin/challenges/[id]/finish">,
) {
  const { id } = await params;
  return toRouteResponse(
    await backendFetch<ChallengeActionResult>(
      `/admin/challenges/${encodeURIComponent(id)}/finish`,
      { method: "POST" },
    ),
  );
}
