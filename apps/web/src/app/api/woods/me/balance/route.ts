import type { WoodBalance } from "@/features/records/types";
import { accountRoute } from "@/shared/api/account-route";

export async function GET(request: Request) {
  return accountRoute<WoodBalance>(request, "/woods/me/balance");
}
