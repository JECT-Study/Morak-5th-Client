import { request } from "@/shared/api/client";

import type { MyCertificationRecord } from "./types";

export const fetchMyCertificationRecord = (
  userId: number,
  challengeId: string,
  signal?: AbortSignal,
) =>
  request<MyCertificationRecord>(
    `/api/challenges/${encodeURIComponent(challengeId)}/certifications/me`,
    { signal, headers: { "x-morak-user-id": String(userId) } },
  );
