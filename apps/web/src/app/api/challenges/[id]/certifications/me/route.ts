import type { MyCertificationRecord } from "@/features/certification/types";
import { accountRoute } from "@/shared/api/account-route";

export async function GET(
  request: Request,
  { params }: RouteContext<"/api/challenges/[id]/certifications/me">,
) {
  const { id } = await params;
  return accountRoute<MyCertificationRecord>(
    request,
    `/challenges/${encodeURIComponent(id)}/certifications/me`,
  );
}
