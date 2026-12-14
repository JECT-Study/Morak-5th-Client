import { useQuery } from "@tanstack/react-query";

import { fetchChallenge } from "./challenge-api";

type UseChallengeOptions = {
  /** false면 요청하지 않는다(홈 카드에서 화면 근처 카드만 받을 때) */
  enabled?: boolean;
  /** 기본(전역) 대신 쓸 신선 유지 시간. 홈 카드 팀원 이름처럼 자주 안 바뀌는 용도에 늘린다 */
  staleTime?: number;
};

/** 챌린지 상세. 상세 화면과 홈 카드(팀원 이름)가 같은 키로 나눠 쓴다. */
export const useChallenge = (id: string, options: UseChallengeOptions = {}) =>
  useQuery({ queryKey: ["challenges", id], queryFn: () => fetchChallenge(id), ...options });
