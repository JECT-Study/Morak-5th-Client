import { useQuery } from "@tanstack/react-query";

import { fetchShop } from "./shop-api";

export const shopKey = (userId: number) => ["shop", userId] as const;

/** 상점을 열 때마다 장작·단계·상품·보유·착용을 새로 받는다. */
export const useShop = (userId: number) =>
  useQuery({
    queryKey: shopKey(userId),
    queryFn: ({ signal }) => fetchShop(userId, signal),
    staleTime: 0,
    refetchOnMount: "always",
  });
