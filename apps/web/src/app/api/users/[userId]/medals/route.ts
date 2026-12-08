import type { MedalItem } from "@/features/records/types";
import { accountRoute } from "@/shared/api/account-route";

export async function GET(
  request: Request,
  { params }: RouteContext<"/api/users/[userId]/medals">,
) {
  const { userId } = await params;
  return accountRoute<{ medals: MedalItem[] }>(
    request,
    `/users/${encodeURIComponent(userId)}/medals`,
  );
}
