import { request } from "@/shared/api/client";

import type {
  MedalCatalog,
  MedalItem,
  MemberRecord,
  MemberRecordSummary,
  MyMedals,
  MyRecords,
  WoodBalance,
  WoodLedger,
} from "./types";

const accountRequest = <T>(path: string, userId: number, signal?: AbortSignal) =>
  request<T>(path, { signal, headers: { "x-morak-user-id": String(userId) } });

export const fetchMyRecords = (userId: number, signal?: AbortSignal) =>
  accountRequest<MyRecords>("/api/users/me/records", userId, signal);
export const fetchMyMedals = (userId: number, signal?: AbortSignal) =>
  accountRequest<MyMedals>("/api/users/me/medals", userId, signal);
export const fetchUserMedals = (viewerId: number, targetId: number, signal?: AbortSignal) =>
  accountRequest<{ medals: MedalItem[] }>(`/api/users/${targetId}/medals`, viewerId, signal);
export const fetchMedalCatalog = (userId: number, signal?: AbortSignal) =>
  accountRequest<MedalCatalog>("/api/medals", userId, signal);
export const fetchMemberRecord = (
  viewerId: number,
  challengeId: number,
  targetId: number,
  signal?: AbortSignal,
) =>
  accountRequest<MemberRecord>(
    `/api/challenges/${challengeId}/members/${targetId}/record`,
    viewerId,
    signal,
  );
export const fetchMemberRecords = (viewerId: number, challengeId: number, signal?: AbortSignal) =>
  accountRequest<MemberRecordSummary[]>(
    `/api/challenges/${challengeId}/members/records`,
    viewerId,
    signal,
  );
export const fetchWoodBalance = (userId: number, signal?: AbortSignal) =>
  accountRequest<WoodBalance>("/api/woods/me/balance", userId, signal);
export const fetchWoodLedger = (userId: number, before: number | null, signal?: AbortSignal) => {
  const query = new URLSearchParams({ limit: "20" });
  if (before !== null) query.set("before", String(before));
  return accountRequest<WoodLedger>(`/api/woods/me/transactions?${query}`, userId, signal);
};
