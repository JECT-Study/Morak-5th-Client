import { useQuery } from "@tanstack/react-query";

import { fetchMyParticipations } from "./challenge-api";

/**
 * 방장 승인을 기다리는 내 신청 목록(GET /users/me/participations?status=PENDING, 위키 4.3·4.6).
 * 모집 중·시작 보류 챌린지만 최근 신청 순으로 오고, 응답 카드는 홈과 같은 MyParticipationItem이다.
 * 내 챌린지 목록을 다시 받을 때(["users", "me", "participations"]) 함께 새로 받는다.
 * TODO: 마이페이지 "신청 확인 중" 시안이 확정되면 화면에 붙인다.
 */
export const usePendingApplications = () =>
  useQuery({
    queryKey: ["users", "me", "participations", "PENDING"],
    queryFn: () => fetchMyParticipations("PENDING"),
    select: (page) => page.items,
  });
