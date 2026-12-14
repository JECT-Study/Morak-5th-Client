import { backendFetch, toRouteResponse } from "@/shared/api/backend";

/** 챌린지를 마지막 날로 되돌리기(POST /admin/challenges/{id}/last-day). 되돌릴 수 없는 상태면 409다. */
export async function POST(
  _: Request,
  { params }: RouteContext<"/api/admin/challenges/[id]/last-day">,
) {
  const { id } = await params;
  return toRouteResponse(
    await backendFetch<unknown>(`/admin/challenges/${encodeURIComponent(id)}/last-day`, {
      method: "POST",
    }),
  );
}
