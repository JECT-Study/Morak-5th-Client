import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import {
  fetchMedalCatalog,
  fetchMemberRecord,
  fetchMyMedals,
  fetchMyRecords,
  fetchUserMedals,
  fetchWoodBalance,
  fetchWoodLedger,
} from "./records-api";

export const useMyRecords = (userId: number) =>
  useQuery({
    queryKey: ["records", userId, "me"],
    queryFn: ({ signal }) => fetchMyRecords(userId, signal),
  });
export const useMyMedals = (userId: number) =>
  useQuery({
    queryKey: ["medals", userId, "me"],
    queryFn: ({ signal }) => fetchMyMedals(userId, signal),
  });
export const useUserMedals = (viewerId: number, targetId: number) =>
  useQuery({
    queryKey: ["medals", viewerId, "user", targetId],
    queryFn: ({ signal }) => fetchUserMedals(viewerId, targetId, signal),
  });
export const useMedalCatalog = (userId: number) =>
  useQuery({
    queryKey: ["medals", userId, "catalog"],
    queryFn: ({ signal }) => fetchMedalCatalog(userId, signal),
  });
export const useMemberRecord = (viewerId: number, challengeId: number, targetId: number) =>
  useQuery({
    queryKey: ["member-record", viewerId, challengeId, targetId],
    queryFn: ({ signal }) => fetchMemberRecord(viewerId, challengeId, targetId, signal),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
  });
export const useWoodBalance = (userId: number) =>
  useQuery({
    queryKey: ["woods", userId, "balance"],
    queryFn: ({ signal }) => fetchWoodBalance(userId, signal),
  });
export const useWoodLedger = (userId: number) =>
  useInfiniteQuery({
    queryKey: ["woods", userId, "transactions"],
    queryFn: ({ pageParam, signal }) => fetchWoodLedger(userId, pageParam, signal),
    initialPageParam: null as number | null,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
