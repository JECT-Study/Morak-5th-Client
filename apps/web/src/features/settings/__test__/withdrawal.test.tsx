import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import WithdrawalPage from "@/app/settings/withdrawal/page";
import type { Button } from "@/shared/ui/button";
import type { Checkbox } from "@/shared/ui/checkbox";

import notice from "../withdrawal-notice.json";

const LOADING = { data: undefined, isError: false };
const FAILED = { data: undefined, isError: true };

const mocks = vi.hoisted(() => ({
  me: vi.fn(),
  points: vi.fn(),
  pending: vi.fn(),
  wood: vi.fn(),
  withdraw: vi.fn(),
  state: vi.fn(),
  setConfirmed: vi.fn(),
  confirmed: false,
  button: {} as ComponentProps<typeof Button>,
  checkbox: {} as ComponentProps<typeof Checkbox>,
}));

vi.mock("react", async (importOriginal) => {
  const react = await importOriginal<typeof import("react")>();
  // 화면에서 false로 시작하는 상태는 확인 체크 하나뿐이다.
  return {
    ...react,
    useState: (initial: unknown) =>
      initial === false ? [mocks.confirmed, mocks.setConfirmed] : react.useState(initial),
  };
});
vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: vi.fn(), replace: vi.fn(), push: vi.fn() }),
}));
vi.mock("@/features/auth/use-my-info", () => ({ useMyInfo: mocks.me }));
vi.mock("@/features/point/use-point-ledger", () => ({ usePointLedger: mocks.points }));
vi.mock("@/features/challenge/use-pending-applications", () => ({
  usePendingApplications: mocks.pending,
}));
vi.mock("@/features/records/use-records", () => ({ useWoodBalance: mocks.wood }));
vi.mock("../use-account", () => ({ useWithdraw: mocks.state }));
vi.mock("@/shared/ui/button", () => ({
  Button: (props: ComponentProps<typeof Button>) => {
    mocks.button = props;
    return <button disabled={props.disabled}>{props.children}</button>;
  },
}));
vi.mock("@/shared/ui/checkbox", () => ({
  Checkbox: (props: ComponentProps<typeof Checkbox>) => {
    mocks.checkbox = props;
    return <span>{props.label}</span>;
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.confirmed = false;
  mocks.me.mockReturnValue({ data: { userId: 7 }, isError: false });
  mocks.points.mockReturnValue({ data: { pages: [{ balance: 12500 }] }, isError: false });
  mocks.pending.mockReturnValue({
    data: [{ pointAmount: 1000 }, { pointAmount: 2500 }],
    isError: false,
  });
  mocks.wood.mockReturnValue({ data: { balance: 1234 }, isError: false });
  mocks.state.mockReturnValue({ withdraw: mocks.withdraw, isPending: false, errorMessage: null });
});

const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/\s/g, "");
const render = () => renderToStaticMarkup(<WithdrawalPage />);
/** 소멸 예정 표의 값 세 칸 */
const amounts = () =>
  [
    ...render()
      .split("소멸 예정</th>")[1]
      .matchAll(/<tr><td[^>]*>[^<]+<\/td><td[^>]*>(.*?)<\/td>/g),
  ].map((m) => m[1].replace(/<[^>]+>/g, ""));

it("확정 문구를 빠짐없이 순서대로 보이고 자리표시에 실제 값을 넣는다", () => {
  const plain = notice.content
    .replace("{잔액}", "12,500")
    .replace("{사용 중 포인트}", "3,500")
    .replace("{장작 잔액}", "1,234")
    .replace(/^\| --- .*$/gm, "")
    .replace(/[#*|\s]/g, "");
  expect(text(render())).toBe(`회원탈퇴안내${plain}안내를모두확인했어요탈퇴하기`);
  expect(amounts()).toEqual(["12,500P", "3,500P", "1,234장작"]);
});

it("실제 값이 0이면 0으로 보인다", () => {
  mocks.points.mockReturnValue({ data: { pages: [{ balance: 0 }] }, isError: false });
  mocks.pending.mockReturnValue({ data: [], isError: false });
  mocks.wood.mockReturnValue({ data: { balance: 0 }, isError: false });
  expect(amounts()).toEqual(["0P", "0P", "0장작"]);
});

it("불러오는 동안 자리표시나 0을 보이지 않는다", () => {
  for (const hook of [mocks.me, mocks.points, mocks.pending]) hook.mockReturnValue(LOADING);
  expect(amounts()).toEqual(["불러오는 중", "불러오는 중", "불러오는 중"]);
});

it("실패한 칸만 알리고 탈퇴는 막지 않는다", () => {
  mocks.confirmed = true;
  mocks.points.mockReturnValue({ data: { pages: [{ balance: 9 }] }, isError: true });
  mocks.wood.mockReturnValue(FAILED);
  expect(amounts()).toEqual(["불러오지 못했어요", "3,500P", "불러오지 못했어요"]);
  expect(mocks.button.disabled).toBe(false);

  mocks.me.mockReturnValue(FAILED);
  mocks.pending.mockReturnValue(FAILED);
  expect(amounts()).toEqual(Array(3).fill("불러오지 못했어요"));
});

it("확인 체크를 해야 탈퇴할 수 있고, 처리 중에는 다시 누를 수 없다", () => {
  render();
  expect(mocks.button.disabled).toBe(true);
  mocks.checkbox.onCheckedChange?.(true);
  expect(mocks.setConfirmed).toHaveBeenCalledWith(true);

  mocks.confirmed = true;
  render();
  expect(mocks.button.disabled).toBe(false);
  expect(mocks.withdraw).not.toHaveBeenCalled();
  mocks.button.onClick?.({} as Parameters<NonNullable<typeof mocks.button.onClick>>[0]);
  expect(mocks.withdraw).toHaveBeenCalledOnce();

  mocks.state.mockReturnValue({ withdraw: mocks.withdraw, isPending: true, errorMessage: null });
  render();
  expect(mocks.button.disabled).toBe(true);
});

it("서버 오류 문구를 버튼 위에 알린다", () => {
  mocks.state.mockReturnValue({
    withdraw: mocks.withdraw,
    isPending: false,
    errorMessage: "진행 중인 챌린지가 있어요.",
  });
  expect(render()).toMatch(/<p role="alert"[^>]*>진행 중인 챌린지가 있어요\.<\/p><button/);
});
