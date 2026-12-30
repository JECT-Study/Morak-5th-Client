import { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import HomeAlertSlot from "../components/home-alert-slot";
import type { HomeBanner } from "../types";
import { invalidateHomeBanner } from "../use-home-banner";

const mocks = vi.hoisted(() => ({
  banner: {} as Record<string, unknown>,
  pointAmount: undefined as number | undefined,
  status: "IN_PROGRESS",
  useChallenge: vi.fn(),
  markRead: vi.fn(),
  onClick: undefined as (() => void) | undefined,
}));

vi.mock("../use-home-banner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../use-home-banner")>()),
  useHomeBanner: () => mocks.banner,
}));
vi.mock("@/features/challenge/use-challenge", () => ({ useChallenge: mocks.useChallenge }));
vi.mock("@/features/notification/use-notifications", () => ({
  useMarkNotificationRead: () => ({ mutate: mocks.markRead }),
}));
vi.mock("next/link", () => ({
  default: ({
    href,
    onClick,
    children,
  }: {
    href: string;
    onClick?: () => void;
    children: ReactNode;
  }) => {
    mocks.onClick = onClick;
    return <a href={href}>{children}</a>;
  },
}));

const success = (data: Partial<HomeBanner>) => ({
  isPending: false,
  isError: false,
  refetch: vi.fn(),
  data: {
    challengeId: 7,
    challengeTitle: "아침 기상",
    certificationId: null,
    notificationId: null,
    count: null,
    pointAmount: null,
    daysLeft: null,
    deadline: null,
    ...data,
  },
});
const render = (challenges: "loading" | "empty" | "present" = "present") =>
  renderToStaticMarkup(<HomeAlertSlot challenges={challenges} />);

beforeEach(() => {
  mocks.markRead.mockReset();
  mocks.useChallenge.mockReset();
  mocks.useChallenge.mockImplementation(() => ({
    data:
      mocks.pointAmount === undefined
        ? undefined
        : { pointAmount: mocks.pointAmount, status: mocks.status },
  }));
  mocks.pointAmount = undefined;
  mocks.status = "IN_PROGRESS";
});

describe("홈 알림 칸", () => {
  it("소식을 누르면 읽음 처리하고, 할 일은 읽음 처리하지 않는다", () => {
    mocks.banner = success({
      type: "CERTIFICATION_REJECTED",
      certificationId: 31,
      notificationId: 5,
    });
    expect(render()).toContain('href="/challenges/7/certifications/31"');
    mocks.onClick?.();
    expect(mocks.markRead).toHaveBeenCalledExactlyOnceWith(5);

    mocks.banner = success({ type: "TODO_TODAY", count: 1 });
    render();
    mocks.onClick?.();
    expect(mocks.markRead).toHaveBeenCalledOnce();
  });

  it("종료·퇴장일 때만 상세를 조회하고, 0P면 포인트 문구를 뺀다", () => {
    mocks.banner = success({ type: "CHALLENGE_ENDED", notificationId: 5 });
    expect(render()).toContain("결과와 환급 포인트 보기");
    expect(mocks.useChallenge).toHaveBeenLastCalledWith("7", { enabled: true });
    mocks.pointAmount = 0;
    expect(render()).toContain(">결과 보기<");

    mocks.banner = success({ type: "ALL_DONE" });
    render();
    expect(mocks.useChallenge).toHaveBeenLastCalledWith("7", { enabled: false });
  });

  it("퇴장은 챌린지가 끝났을 때만 결과로, 진행 중이거나 상태를 모르면 알림함으로 간다", () => {
    mocks.banner = success({ type: "EXPELLED", notificationId: 5 });
    expect(render()).toContain('href="/notifications"');

    mocks.pointAmount = 1500;
    for (const status of ["IN_PROGRESS", "FINALIZING"]) {
      mocks.status = status;
      expect(render()).toContain('href="/notifications"');
    }
    mocks.status = "ENDED";
    expect(render()).toContain('href="/challenges/7/results"');
  });

  it("빈 홈에서는 BROWSE만 숨긴다", () => {
    mocks.banner = success({ type: "BROWSE", challengeId: null });
    expect(render("empty")).toBe("");
    expect(render("present")).toContain('href="/challenges"');
    // 목록을 아직 모르면 나타났다 사라지지 않게 자리만 둔다.
    expect(render("loading")).toContain('data-slot="skeleton"');
    mocks.banner = success({ type: "EXPELLED", notificationId: 5 });
    expect(render("empty")).toContain("챌린지에서 퇴장됐어요");
  });

  it("불러오는 동안 자리를 두고, 실패하거나 모르는 종류면 숨긴다", () => {
    mocks.banner = { isPending: true, isError: false };
    expect(render()).toContain('data-slot="skeleton"');
    mocks.banner = { isPending: false, isError: true };
    expect(render()).toBe("");
    mocks.banner = success({ type: "SOMETHING_NEW" });
    expect(render()).toBe("");
  });
});

it("홈이 안 보이는 동안에도 알림 칸을 바로 다시 받는다", async () => {
  const client = new QueryClient();
  const queryFn = vi.fn(() => Promise.resolve(1));
  await client.fetchQuery({ queryKey: ["users", "me", "home-banner"], queryFn });
  await invalidateHomeBanner(client);
  expect(queryFn).toHaveBeenCalledTimes(2);
});
