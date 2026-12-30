import type { Equipped } from "@/features/shop/types";
import { accountRoute } from "@/shared/api/account-route";

export async function PUT(request: Request) {
  const json: unknown = await request.json().catch(() => null);
  return accountRoute<Equipped>(request, "/shop/equips", { method: "PUT", json });
}
