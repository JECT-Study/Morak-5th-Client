import { useQuery } from "@tanstack/react-query";

import { request } from "@/shared/api/client";

import type { UserProfile } from "./types";

/** 사용자 프로필. userId를 모르면(내 정보 로딩 중) 부르지 않는다. */
export const useUserProfile = (userId: number | undefined) =>
  useQuery({
    queryKey: ["users", userId, "profile"],
    queryFn: () => request<UserProfile>(`/api/users/${userId}`),
    enabled: userId !== undefined,
  });

/** 채팅 팀원 프로필은 조회 계정별로 분리하고 화면을 닫으면 캐시를 비운다. */
export const useMemberProfile = (viewerId: number, targetId: number) =>
  useQuery({
    queryKey: ["chat-member-profile", viewerId, targetId],
    queryFn: ({ signal }) =>
      request<UserProfile>(`/api/users/${targetId}`, {
        signal,
        headers: { "x-morak-user-id": String(viewerId) },
      }),
    staleTime: 0,
    gcTime: 0,
  });
