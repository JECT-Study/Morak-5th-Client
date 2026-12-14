import type { CertificationDetail } from "@/features/certification/types";
import { accountRoute } from "@/shared/api/account-route";

export async function GET(
  request: Request,
  { params }: RouteContext<"/api/challenges/[id]/certifications/[certificationId]">,
) {
  const { id, certificationId } = await params;
  return accountRoute<CertificationDetail>(
    request,
    `/challenges/${encodeURIComponent(id)}/certifications/${encodeURIComponent(certificationId)}`,
  );
}
