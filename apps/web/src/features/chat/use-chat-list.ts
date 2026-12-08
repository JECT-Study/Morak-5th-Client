import { useQuery } from "@tanstack/react-query";

import type { MyUserInfo } from "@/features/auth/types";
import { fetchChallenge } from "@/features/challenge/challenge-api";
import { request } from "@/shared/api/client";

import { fetchChatRooms, type ChatRoomStatus } from "./chat-api";

/** 계정을 다시 확인하는 동안 이전 계정의 목록을 표시하지 않는다. */
export const useChatIdentity = (refetchOnMount: boolean | "always" = "always") =>
  useQuery({
    queryKey: ["chat", "identity"],
    queryFn: ({ signal }) => request<MyUserInfo>("/api/users/me", { signal }),
    staleTime: 0,
    refetchOnMount,
  });

/** 첫 진입에서는 계정을 다시 확인하고, 이후 백그라운드 확인은 방을 유지한다. */
export const useChatRoomIdentity = () => {
  const identity = useChatIdentity();
  return { ...identity, verified: identity.isFetchedAfterMount };
};

export const chatRoomsKey = (userId: number) => ["chat", "rooms", userId] as const;

/** 채팅방의 제목·상태도 계정 간 캐시를 공유하지 않는다. */
export const useChatChallenge = (userId: number, challengeId: string) =>
  useQuery({
    queryKey: ["chat", "challenge", userId, challengeId],
    queryFn: () => fetchChallenge(challengeId),
  });

export const useChatList = (
  userId: number | undefined,
  status: ChatRoomStatus,
  keyword = "",
  retainPrevious = false,
) =>
  useQuery({
    queryKey: [...chatRoomsKey(userId ?? 0), status, keyword, retainPrevious],
    queryFn: ({ signal }) => fetchChatRooms(status, signal, keyword),
    enabled: userId !== undefined,
    staleTime: 30_000,
    placeholderData: (previous, previousQuery) => {
      const key = previousQuery?.queryKey;
      return retainPrevious &&
        userId !== undefined &&
        key?.[2] === userId &&
        key?.[3] === status &&
        key?.[5] === true
        ? previous
        : undefined;
    },
  });
