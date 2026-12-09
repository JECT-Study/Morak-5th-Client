import { useQuery } from "@tanstack/react-query";

import { fetchChallenge } from "./challenge-api";
import type { ChallengeView } from "./types";
import { request } from "@/shared/api/client";

/** 챌린지 상세. 상세 화면과 (나중에) 그룹 화면이 같은 키로 나눠 쓴다. */
export const useChallenge = (id: string) =>
  useQuery({ queryKey: ["challenges", id], queryFn: () => fetchChallenge(id) });

/** 개인 화면에서 쿠키 계정을 검증한 상세. 다른 계정과 캐시를 공유하지 않는다. */
export const useAccountChallenge = (userId: number, id: string) =>
  useQuery({
    queryKey: ["challenges", userId, id, "account"] as const,
    queryFn: ({ signal }) =>
      request<ChallengeView>(`/api/challenges/${encodeURIComponent(id)}/account`, {
        signal,
        headers: { "x-morak-user-id": String(userId) },
      }),
    gcTime: 0,
    staleTime: 0,
    refetchOnMount: "always",
  });
