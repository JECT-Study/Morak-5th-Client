import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import RecruitingChallenges from "../components/recruiting/recruiting-challenges";

let query = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: () => {}, push: () => {} }),
  usePathname: () => "/challenges",
  useSearchParams: () => new URLSearchParams(query),
}));

const render = (nextQuery: string) => {
  query = nextQuery;
  const html = renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <RecruitingChallenges />
    </QueryClientProvider>,
  );
  const chips = [
    ...html.matchAll(/<button data-slot="chip"[^>]*aria-pressed="(\w+)"[^>]*>([^<]+)/g),
  ];
  return {
    pressed: chips.filter((chip) => chip[1] === "true").map((chip) => chip[2].trim()),
    reset: html.includes('aria-label="필터 초기화"'),
    count: html.match(/aria-label="통합 필터[^"]*".*?<span[^>]*>(\d)<\/span>/)?.[1],
  };
};

describe("모집 목록 필터 줄", () => {
  it.each([
    ["category=STUDY", "관심분야"],
    ["duration=7", "기간"],
    ["maxPoint=0", "포인트"],
  ])("%s 하나만 고르면 그 칩만 켜지고 초기화와 개수가 없다", (nextQuery, label) => {
    expect(render(nextQuery)).toEqual({ pressed: [label], reset: false, count: undefined });
  });

  it("둘 이상이면 칩은 그대로 두고 개수와 초기화를 보인다", () => {
    expect(render("category=STUDY&maxPoint=2000")).toEqual({
      pressed: [],
      reset: true,
      count: "2",
    });
    expect(render("category=STUDY&duration=7&maxPoint=2000").count).toBe("3");
  });

  it("주소에 maxPoint=5000으로 들어오면 포인트 조건이 없는 모습이다", () => {
    expect(render("maxPoint=5000")).toEqual({ pressed: [], reset: false, count: undefined });
    expect(render("category=STUDY&maxPoint=5000").pressed).toEqual(["관심분야"]);
  });

  it("검색어는 필터 개수에 넣지 않는다", () => {
    expect(render("q=기상")).toEqual({ pressed: [], reset: false, count: undefined });
  });
});
