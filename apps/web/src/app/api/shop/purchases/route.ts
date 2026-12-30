import type { PurchaseResult } from "@/features/shop/types";
import { accountRoute } from "@/shared/api/account-route";

export async function POST(request: Request) {
  const json: unknown = await request.json().catch(() => null);
  return accountRoute<PurchaseResult>(request, "/shop/purchases", { method: "POST", json });
}
