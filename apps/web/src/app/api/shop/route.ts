import type { Shop } from "@/features/shop/types";
import { accountRoute } from "@/shared/api/account-route";

export async function GET(request: Request) {
  return accountRoute<Shop>(request, "/shop");
}
