import { useQuery } from "@tanstack/react-query";

import type { MyUserInfo } from "@/features/auth/types";
import { request } from "@/shared/api/client";

import { fetchChatRooms, type ChatRoomStatus } from "./chat-api";

/** 계정을 다시 확인하는 동안 이전 계정의 목록을 표시하지 않는다. */
export const useChatIdentity = () =>
  useQuery({
    queryKey: ["chat", "identity"],
    queryFn: ({ signal }) => request<MyUserInfo>("/api/users/me", { signal }),
    staleTime: 0,
    refetchOnMount: "always",
  });

export const chatRoomsKey = (userId: number) => ["chat", "rooms", userId] as const;

export const useChatList = (userId: number | undefined, status: ChatRoomStatus) =>
  useQuery({
    queryKey: [...chatRoomsKey(userId ?? 0), status],
    queryFn: ({ signal }) => fetchChatRooms(status, signal),
    enabled: userId !== undefined,
    staleTime: 0,
  });
