import { useQuery } from "@tanstack/react-query";

import { fetchMyCertificationRecord } from "./my-certification-api";

export const myCertificationRecordKey = (userId: number, challengeId: string) =>
  ["my-certification-record", userId, challengeId] as const;

/** 사진 주소는 300초 동안 유효하다. 계정을 포함해 캐시를 분리한다. */
export const useMyCertificationRecord = (userId: number, challengeId: string) =>
  useQuery({
    queryKey: myCertificationRecordKey(userId, challengeId),
    queryFn: ({ signal }) => fetchMyCertificationRecord(userId, challengeId, signal),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
  });
