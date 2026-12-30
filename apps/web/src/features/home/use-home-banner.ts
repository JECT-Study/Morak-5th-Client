import { useQuery, type QueryClient } from "@tanstack/react-query";

import { request } from "@/shared/api/client";

import type { HomeBanner } from "./types";

const HOME_BANNER_KEY = ["users", "me", "home-banner"] as const;

/** 홈 알림 칸. 홈으로 돌아올 때마다 다시 받는다. */
export const useHomeBanner = () =>
  useQuery({
    queryKey: HOME_BANNER_KEY,
    queryFn: () => request<HomeBanner>("/api/users/me/home-banner"),
    staleTime: 0,
    refetchOnMount: "always",
  });

/**
 * 홈 알림 칸을 다시 받는다. 다른 화면에서 처리한 뒤 홈으로 돌아왔을 때 이미 확인한 내용이
 * 잠깐 보이지 않도록, 홈이 안 보이는 동안에도 바로 받는다.
 */
export const invalidateHomeBanner = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: HOME_BANNER_KEY, refetchType: "all" });
