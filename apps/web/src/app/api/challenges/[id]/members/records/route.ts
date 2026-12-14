import type { MemberRecordSummary } from "@/features/records/types";
import { accountRoute } from "@/shared/api/account-route";

export async function GET(
  request: Request,
  { params }: RouteContext<"/api/challenges/[id]/members/records">,
) {
  const { id } = await params;
  return accountRoute<MemberRecordSummary[]>(
    request,
    `/challenges/${encodeURIComponent(id)}/members/records`,
  );
}
