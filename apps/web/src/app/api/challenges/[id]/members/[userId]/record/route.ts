import type { MemberRecord } from "@/features/records/types";
import { accountRoute } from "@/shared/api/account-route";

export async function GET(
  request: Request,
  { params }: RouteContext<"/api/challenges/[id]/members/[userId]/record">,
) {
  const { id, userId } = await params;
  return accountRoute<MemberRecord>(
    request,
    `/challenges/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}/record`,
  );
}
