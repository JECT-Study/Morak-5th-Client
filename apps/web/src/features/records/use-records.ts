import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import {
  fetchMedalCatalog,
  fetchMemberRecord,
  fetchMemberRecords,
  fetchMyMedals,
  fetchMyRecords,
  fetchUserMedals,
  fetchWoodBalance,
  fetchWoodLedger,
} from "./records-api";

export const recordKeys = {
  myRecords: (userId: number) => ["records", userId, "me"] as const,
  myMedals: (userId: number) => ["medals", userId, "me"] as const,
  userMedals: (viewerId: number, targetId: number) =>
    ["medals", viewerId, "user", targetId] as const,
  catalog: (userId: number) => ["medals", userId, "catalog"] as const,
  member: (viewerId: number, challengeId: number, targetId: number) =>
    ["member-record", viewerId, challengeId, targetId] as const,
  members: (viewerId: number, challengeId: number) =>
    ["member-records", viewerId, challengeId] as const,
  woodBalance: (userId: number) => ["woods", userId, "balance"] as const,
  woodLedger: (userId: number) => ["woods", userId, "transactions"] as const,
};

export const useMyRecords = (userId: number) =>
  useQuery({
    queryKey: recordKeys.myRecords(userId),
    queryFn: ({ signal }) => fetchMyRecords(userId, signal),
  });
export const useMyMedals = (userId: number) =>
  useQuery({
    queryKey: recordKeys.myMedals(userId),
    queryFn: ({ signal }) => fetchMyMedals(userId, signal),
  });
export const useUserMedals = (viewerId: number, targetId: number) =>
  useQuery({
    queryKey: recordKeys.userMedals(viewerId, targetId),
    queryFn: ({ signal }) => fetchUserMedals(viewerId, targetId, signal),
  });
export const useMedalCatalog = (userId: number) =>
  useQuery({
    queryKey: recordKeys.catalog(userId),
    queryFn: ({ signal }) => fetchMedalCatalog(userId, signal),
  });
export const useMemberRecord = (viewerId: number, challengeId: number, targetId: number) =>
  useQuery({
    queryKey: recordKeys.member(viewerId, challengeId, targetId),
    queryFn: ({ signal }) => fetchMemberRecord(viewerId, challengeId, targetId, signal),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
  });
export const useMemberRecords = (viewerId: number, challengeId: number, enabled = true) =>
  useQuery({
    queryKey: recordKeys.members(viewerId, challengeId),
    queryFn: ({ signal }) => fetchMemberRecords(viewerId, challengeId, signal),
    enabled,
    // 판정 결과로 수치가 바뀌므로 탭에 들어올 때마다 새로 받는다
    staleTime: 0,
    refetchOnMount: "always",
  });
export const useWoodBalance = (userId: number) =>
  useQuery({
    queryKey: recordKeys.woodBalance(userId),
    queryFn: ({ signal }) => fetchWoodBalance(userId, signal),
  });
export const useWoodLedger = (userId: number) =>
  useInfiniteQuery({
    queryKey: recordKeys.woodLedger(userId),
    queryFn: ({ pageParam, signal }) => fetchWoodLedger(userId, pageParam, signal),
    initialPageParam: null as number | null,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
