import { request } from "@/shared/api/client";
import type { CertificationDetail } from "./types";

export const fetchCertificationDetail = (
  userId: number,
  challengeId: string,
  certificationId: string,
  signal?: AbortSignal,
) =>
  request<CertificationDetail>(
    `/api/challenges/${encodeURIComponent(challengeId)}/certifications/${encodeURIComponent(certificationId)}`,
    { signal, headers: { "x-morak-user-id": String(userId) } },
  );
