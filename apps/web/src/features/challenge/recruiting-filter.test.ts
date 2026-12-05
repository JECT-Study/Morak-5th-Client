import { describe, expect, it, vi } from "vitest";
import { filterAndSortChallenges } from "./recruiting-filter";
import type { ChallengeListItem } from "./recruiting-types";
import { collectRecruitingChallenges, recruitingQueryKey } from "./use-recruiting-challenges";
import { request } from "@/shared/api/client";
import { QueryClient, QueryObserver } from "@tanstack/react-query";

vi.mock("@/shared/api/client", () => ({ request: vi.fn() }));
const item = (id: number, endDate: string, pointAmount = 0): ChallengeListItem => ({
  id,
  endDate,
  pointAmount,
  startDate: "2026-01-01",
  title: "test",
  description: null,
  category: "STUDY",
  capacity: 5,
  currentCount: 2,
  coverImageUrl: null,
});
describe("모집 필터", () => {
  it("기간 경계와 포인트의 0 및 5000을 포함한다", () => {
    const items = [
      item(1, "2026-01-07"),
      item(2, "2026-01-14", 5000),
      item(3, "2026-01-30", 5000),
      item(4, "2026-01-31", 5001),
      item(5, "2026-01-10"),
      item(6, "2026-01-21"),
    ];
    expect(
      filterAndSortChallenges(items, { duration: 7, maxPoint: 0 }, "latest").map((x) => x.id),
    ).toEqual([1]);
    expect(
      filterAndSortChallenges(items, { duration: 14, maxPoint: 5000 }, "latest").map((x) => x.id),
    ).toEqual([2]);
    expect(
      filterAndSortChallenges(items, { duration: 30, maxPoint: 5000 }, "latest").map((x) => x.id),
    ).toEqual([3]);
    expect(filterAndSortChallenges(items, { duration: 30 }, "latest").map((x) => x.id)).toEqual([
      4, 3,
    ]);
    expect(filterAndSortChallenges(items, {}, "latest")).toHaveLength(6);
  });
  it("동률이면 입력 순서를 보존한다", () => {
    const items = [item(3, "2026-01-07"), item(1, "2026-01-07")];
    expect(filterAndSortChallenges(items, {}, "deadline").map((x) => x.id)).toEqual([3, 1]);
    expect(filterAndSortChallenges(items, {}, "remaining").map((x) => x.id)).toEqual([3, 1]);
  });
  it("마감일, 최신 ID, 남은 자리 순으로 결과를 정렬한다", () => {
    const items = [
      { ...item(2, "2026-01-07"), startDate: "2026-01-03", currentCount: 3 },
      { ...item(3, "2026-01-07"), startDate: "2026-01-02", currentCount: 1 },
      { ...item(1, "2026-01-07"), startDate: "2026-01-01", currentCount: 4 },
    ];
    expect(filterAndSortChallenges(items, {}, "deadline").map((x) => x.id)).toEqual([1, 3, 2]);
    expect(filterAndSortChallenges(items, {}, "latest").map((x) => x.id)).toEqual([3, 2, 1]);
    expect(filterAndSortChallenges(items, {}, "remaining").map((x) => x.id)).toEqual([1, 2, 3]);
  });
});
describe("페이지 수집", () => {
  it("페이지 경계를 끝까지 수집하고 중복 항목을 제거한다", async () => {
    vi.mocked(request)
      .mockReset()
      .mockResolvedValueOnce({ items: [item(2, "2026-01-07")], hasNext: true, nextCursor: 2 })
      .mockResolvedValueOnce({
        items: [item(2, "2026-01-07"), item(1, "2026-01-07")],
        hasNext: false,
        nextCursor: null,
      });
    expect(
      (await collectRecruitingChallenges({}, new AbortController().signal)).items.map((x) => x.id),
    ).toEqual([2, 1]);
  });
  it("반복 커서와 실패를 숨기지 않는다", async () => {
    vi.mocked(request).mockReset().mockResolvedValue({ items: [], hasNext: true, nextCursor: 1 });
    await expect(collectRecruitingChallenges({}, new AbortController().signal)).rejects.toThrow();
    vi.mocked(request).mockReset().mockRejectedValue(new Error("network"));
    await expect(collectRecruitingChallenges({}, new AbortController().signal)).rejects.toThrow(
      "network",
    );
  });
  it("20페이지 상한에서 일부 결과로 표시한다", async () => {
    let n = 0;
    vi.mocked(request)
      .mockReset()
      .mockImplementation(async () => ({ items: [], hasNext: true, nextCursor: ++n }));
    expect((await collectRecruitingChallenges({}, new AbortController().signal)).partial).toBe(
      true,
    );
    expect(n).toBe(20);
  });
});

it("검색어와 관심 분야가 바뀌면 진행 중인 이전 결과는 표시하지 않는다", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let finishOld!: (value: unknown) => void;
  const oldPage = new Promise((resolve) => {
    finishOld = resolve;
  });
  vi.mocked(request)
    .mockReset()
    .mockImplementation(async (url) => {
      if (String(url).includes("keyword=old")) return oldPage as never;
      return { items: [item(2, "2026-01-07")], hasNext: false, nextCursor: null } as never;
    });
  const options = (filter: Parameters<typeof recruitingQueryKey>[0]) => ({
    queryKey: recruitingQueryKey(filter),
    queryFn: ({ signal }: { signal: AbortSignal }) => collectRecruitingChallenges(filter, signal),
  });
  const observer = new QueryObserver(client, options({ keyword: "old" }));
  const unsubscribe = observer.subscribe(() => {});
  observer.setOptions(options({ keyword: "new", category: "STUDY" }));
  await vi.waitFor(() => expect(observer.getCurrentResult().data?.items[0].id).toBe(2));
  finishOld({ items: [item(999, "2026-01-07")], hasNext: false, nextCursor: null });
  await Promise.resolve();
  expect(observer.getCurrentResult().data?.items.map((x) => x.id)).toEqual([2]);
  expect(
    vi
      .mocked(request)
      .mock.calls.some(
        ([url]) => String(url).includes("category=STUDY") && String(url).includes("keyword=new"),
      ),
  ).toBe(true);
  unsubscribe();
  client.clear();
});
