import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import HeaderPoint from "../components/header-point";

const mocks = vi.hoisted(() => ({
  identity: {} as Record<string, unknown>,
  points: {} as Record<string, unknown>,
  wood: {} as Record<string, unknown>,
}));
vi.mock("@/features/chat/use-chat-list", () => ({ useChatIdentity: () => mocks.identity }));
vi.mock("@/features/records/use-records", () => ({ useWoodBalance: () => mocks.wood }));
vi.mock("../use-point-ledger", () => ({ usePointLedger: () => mocks.points }));

const render = () => renderToStaticMarkup(<HeaderPoint />);
const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

beforeEach(() => {
  mocks.identity = { data: { userId: 7 }, isError: false, isFetchedAfterMount: true };
  mocks.points = { data: { pages: [{ balance: 4250 }] } };
  mocks.wood = { isSuccess: true, data: { balance: 0 } };
});

it("포인트와 장작 값을 읽어 주고 포인트 내역으로 연결한다", () => {
  const html = render();
  expect(html).toMatch(/^<a [^>]*href="\/my\/points"/);
  expect(text(html)).toBe("보유 포인트 4,250 보유 장작 0 포인트 내역 보기");
});

it("잔액을 모를 때도 -를 보이고 내역으로 갈 수 있다", () => {
  mocks.points = {};
  mocks.wood = { isSuccess: false };
  const html = render();
  expect(html).toContain('href="/my/points"');
  expect(text(html)).toBe("보유 포인트 - 보유 장작 - 포인트 내역 보기");
});

it("비로그인이면 숨긴다", () => {
  mocks.identity = { isError: true, isFetchedAfterMount: true };
  expect(render()).toBe("");
});
