import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { request } from "@/shared/api/client";

import type { ChallengeAction } from "./actions";
import type { AdminChallenge, ChallengeActionResult } from "./types";

/** 운영진 챌린지 API(서버 D-60). 브라우저는 BFF(`/api/admin/*`)만 부른다. ADMIN이 아니면 403이다. */
const BASE = "/api/admin/challenges";

export const adminChallengeKeys = {
  all: ["admin-challenge"] as const,
};

export const useAdminChallenges = () =>
  useQuery({
    queryKey: adminChallengeKeys.all,
    queryFn: () => request<AdminChallenge[]>(BASE),
    staleTime: 0,
  });

export const useChallengeAction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ challengeId, action }: { challengeId: number; action: ChallengeAction }) =>
      request<ChallengeActionResult>(`${BASE}/${challengeId}/${action}`, { method: "POST" }),
    // 실패해도(그사이 정산됨 등) 목록의 상태가 바뀌었을 수 있다.
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminChallengeKeys.all }),
  });
};
