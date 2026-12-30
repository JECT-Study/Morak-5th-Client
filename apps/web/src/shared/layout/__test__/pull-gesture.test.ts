import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import {
  canPullToRefresh,
  isRefreshTarget,
  judgePull,
  PULL_THRESHOLD,
  pullDistance,
} from "../pull-gesture";

describe("canPullToRefresh", () => {
  it.each([
    "/",
    "/challenges",
    "/chats",
    "/my",
    "/my/challenges",
    "/my/medals",
    "/my/points",
    "/notifications",
    "/challenges/12",
    "/challenges/12/records",
    "/challenges/12/records/2026-12-20",
    "/challenges/12/certifications/34",
    "/challenges/12/results",
    "/challenges/12/manage/certifications",
    "/challenges/12/manage/requests",
  ])("목록·조회 화면 %s에서 동작한다", (path) => {
    expect(canPullToRefresh(path)).toBe(true);
  });

  it.each([
    "/challenges/new",
    "/challenges/new/daily",
    "/challenges/12/chat",
    "/challenges/12/certifications/new",
    "/login",
    "/onboarding",
    "/my/edit",
    "/settings",
    "/settings/withdrawal",
    "/invite/ABC123",
    "/admin",
    "/admin/challenges",
    "/admin/12",
  ])("입력·제외 화면 %s에서 동작하지 않는다", (path) => {
    expect(canPullToRefresh(path)).toBe(false);
  });
});

describe("judgePull", () => {
  it("조금 움직였을 때는 방향을 정하지 않는다", () => {
    expect(judgePull(2, 3)).toBe("undecided");
  });

  it("아래로 움직이면 당기기다", () => {
    expect(judgePull(5, 12)).toBe("pull");
  });

  it("가로 스와이프·대각선·위로 밀기는 당기기가 아니다", () => {
    expect(judgePull(20, 6)).toBe("ignore");
    expect(judgePull(-20, 6)).toBe("ignore");
    expect(judgePull(10, 10)).toBe("ignore");
    expect(judgePull(0, -12)).toBe("ignore");
  });
});

describe("pullDistance", () => {
  it("손가락의 절반만큼 내려오고 최대 거리에서 멈춘다", () => {
    expect(pullDistance(100)).toBe(50);
    expect(pullDistance(1000)).toBe(96);
  });

  it("시작점보다 위로 되돌리면 0이라 새로고침하지 않는다", () => {
    expect(pullDistance(-30)).toBe(0);
    expect(pullDistance(-30)).toBeLessThan(PULL_THRESHOLD);
  });
});

describe("isRefreshTarget", () => {
  it("보이는 쿼리만 다시 받고, 확인된 계정은 다시 확인하지 않으며, 실패해도 끝난다", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const list = vi.fn().mockResolvedValueOnce("목록").mockRejectedValueOnce(new Error("실패"));
    const identity = vi.fn().mockResolvedValue("계정");
    const hidden = vi.fn().mockResolvedValue("숨은 화면");
    const unsubscribes = [
      { queryKey: ["challenges"], queryFn: list },
      { queryKey: ["chat", "identity"], queryFn: identity },
    ].map((options) => new QueryObserver(client, options).subscribe(() => undefined));
    await client.prefetchQuery({ queryKey: ["hidden"], queryFn: hidden });
    await vi.waitFor(() => expect(client.isFetching()).toBe(0));

    await client.refetchQueries({ type: "active", predicate: isRefreshTarget });

    expect(list).toHaveBeenCalledTimes(2);
    expect(identity).toHaveBeenCalledTimes(1);
    expect(hidden).toHaveBeenCalledTimes(1);
    unsubscribes.forEach((unsubscribe) => unsubscribe());
    client.clear();
  });

  it("계정 확인에 실패한 상태면 다시 확인한다", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const queryKey = ["chat", "identity"];
    await client.prefetchQuery({ queryKey, queryFn: () => Promise.reject(new Error("실패")) });
    expect(isRefreshTarget(client.getQueryCache().find({ queryKey })!)).toBe(true);
    client.clear();
  });
});
