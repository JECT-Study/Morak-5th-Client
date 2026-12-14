import type { AdminChallenge } from "@/features/admin-challenge/types";
import { backendFetch, toRouteResponse } from "@/shared/api/backend";

/** 진행 중·결과 확정 대기 챌린지 목록(GET /admin/challenges) */
export async function GET() {
  return toRouteResponse(await backendFetch<AdminChallenge[]>("/admin/challenges"));
}
