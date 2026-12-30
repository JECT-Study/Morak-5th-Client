import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import PendingApplications from "../components/pending-applications";

const mocks = vi.hoisted(() => ({ query: {} as Record<string, unknown> }));
vi.mock("../use-pending-applications", () => ({ usePendingApplications: () => mocks.query }));

const render = (query: Record<string, unknown>) => {
  mocks.query = { isError: false, refetch: vi.fn(), ...query };
  return renderToStaticMarkup(<PendingApplications />);
};

it("대기 중인 신청마다 제목·기간·상태를 보이고 챌린지 상세로 연결한다", () => {
  const item = { coverImageUrl: null, startDate: "2026-12-01", endDate: "2026-12-14" };
  const html = render({
    data: [
      { ...item, participationId: 1, challengeId: 31, title: "아침 기상" },
      { ...item, participationId: 2, challengeId: 32, title: "독서 모임" },
    ],
  });
  expect(html).toContain("승인 대기 중인 신청");
  expect(html).toContain("12.01~12.14");
  expect(html).toContain("아침 기상");
  expect([...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1])).toEqual([
    "/challenges/31",
    "/challenges/32",
  ]);
});

it("신청이 없거나 불러오는 중이면 묶음을 숨긴다", () => {
  expect(render({ data: [] })).toBe("");
  expect(render({ data: undefined })).toBe("");
});

it("불러오지 못하면 다시 시도할 수 있다", () => {
  expect(render({ data: undefined, isError: true })).toContain("다시 시도");
});
