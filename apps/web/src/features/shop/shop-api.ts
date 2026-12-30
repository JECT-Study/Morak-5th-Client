import { request } from "@/shared/api/client";

import type { Equipped, PurchaseInput, PurchaseResult, Shop, ShopSlot } from "./types";

const account = (userId: number) => ({ "x-morak-user-id": String(userId) });

export const fetchShop = (userId: number, signal?: AbortSignal) =>
  request<Shop>("/api/shop", { signal, headers: account(userId) });

export const purchaseItem = (userId: number, input: PurchaseInput, signal?: AbortSignal) =>
  request<PurchaseResult>("/api/shop/purchases", {
    method: "POST",
    json: input,
    signal,
    headers: account(userId),
  });

export const changeEquip = (userId: number, slot: ShopSlot, itemCode: string | null) =>
  request<Equipped>("/api/shop/equips", {
    method: "PUT",
    json: { slot, itemCode },
    headers: account(userId),
  });
