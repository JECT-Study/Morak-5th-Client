import { useQuery } from "@tanstack/react-query";

import { request } from "@/shared/api/client";

import { fetchChallenge } from "./challenge-api";
import type { ChallengeView } from "./types";

type UseChallengeOptions = {
  /** false면 요청하지 않는다(홈 카드에서 화면 근처 카드만 받을 때) */
  enabled?: boolean;
  /** 기본(전역) 대신 쓸 신선 유지 시간. 홈 카드 팀원 이름처럼 자주 안 바뀌는 용도에 늘린다 */
  staleTime?: number;
};

/** 챌린지 상세. 상세 화면과 홈 카드(팀원 이름)가 같은 키로 나눠 쓴다. */
export const useChallenge = (id: string, options: UseChallengeOptions = {}) =>
  useQuery({ queryKey: ["challenges", id], queryFn: () => fetchChallenge(id), ...options });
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
