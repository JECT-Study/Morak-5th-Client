import { useQuery } from "@tanstack/react-query";
import { fetchCertificationDetail } from "./certification-detail-api";
import { retryCertificationQuery } from "./retry-certification-query";

export const useCertificationDetail = (
  userId: number,
  challengeId: string,
  certificationId: string,
) =>
  useQuery({
    queryKey: ["certification-detail", userId, challengeId, certificationId],
    queryFn: ({ signal }) => fetchCertificationDetail(userId, challengeId, certificationId, signal),
    retry: retryCertificationQuery,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
  });
