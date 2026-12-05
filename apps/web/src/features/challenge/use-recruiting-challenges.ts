import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { MyUserInfo } from "@/features/auth/types";
import { request } from "@/shared/api/client";
import type { ChallengePage, RecruitingFilter } from "./recruiting-types";

const PAGE_SIZE = 20;
const MAX_PAGES = 20;

/** BE가 필터·정렬·총 개수를 제공할 때까지 최대 20페이지의 일부 결과를 사용한다. */
export async function collectRecruitingChallenges(filter: RecruitingFilter, signal: AbortSignal) {
  const items: ChallengePage["items"] = [];
  const seenCursors = new Set<number>();
  const seenIds = new Set<number>();
  let cursor: number | null = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const query = new URLSearchParams({ size: String(PAGE_SIZE) });
    if (filter.category) query.set("category", filter.category);
    if (filter.keyword) query.set("keyword", filter.keyword);
    if (cursor !== null) query.set("cursor", String(cursor));
    const result = await request<ChallengePage>(`/api/challenges?${query}`, { signal });
    for (const item of result.items)
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        items.push(item);
      }
    if (!result.hasNext) return { items, partial: false };
    if (result.nextCursor === null || seenCursors.has(result.nextCursor))
      throw new Error("잘못된 페이지 커서");
    seenCursors.add(result.nextCursor);
    cursor = result.nextCursor;
  }
  return { items, partial: true };
}

export const recruitingQueryKey = (filter: RecruitingFilter, userId: number | undefined) =>
  ["challenges", "recruiting", userId, filter.category, filter.keyword] as const;

export async function collectVerifiedRecruitingChallenges(
  filter: RecruitingFilter,
  userId: number | undefined,
  signal: AbortSignal,
  refreshIdentity: () => void,
) {
  const result = await collectRecruitingChallenges(filter, signal);
  try {
    const current = await request<MyUserInfo>("/api/users/me", { signal });
    if (current.userId === userId) return result;
  } catch (error) {
    if (signal.aborted) throw error;
    refreshIdentity();
    throw error;
  }
  refreshIdentity();
  throw new Error("Account changed while loading challenges");
}

export const useRecruitingChallenges = (filter: RecruitingFilter, userId: number | undefined) => {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: recruitingQueryKey(filter, userId),
    queryFn: ({ signal }) =>
      collectVerifiedRecruitingChallenges(filter, userId, signal, () => {
        void queryClient.invalidateQueries({ queryKey: ["chat", "identity"] });
      }),
    enabled: userId !== undefined,
    retry: false,
  });
};
