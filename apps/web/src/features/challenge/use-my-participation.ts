import { useQuery } from "@tanstack/react-query";

import { fetchMyParticipations } from "./challenge-api";

/**
 * 상세 응답에 없는 내 역할, 판정 대기 건수와 시작 보류 정보를 내 챌린지 목록(HOME)에서 찾는다.
 *
 * @param enabled 참여 기록이 있을 때만 부른다(둘러보기·미참여자는 요청하지 않는다).
 */
export const useMyParticipation = (challengeId: string, enabled: boolean) =>
  useQuery({
    queryKey: ["users", "me", "participations"],
    queryFn: () => fetchMyParticipations(),
    enabled,
    select: (page) => page.items.find((item) => String(item.challengeId) === challengeId) ?? null,
  });
