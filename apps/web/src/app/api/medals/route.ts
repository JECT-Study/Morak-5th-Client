import type { MedalCatalog } from "@/features/records/types";
import { accountRoute } from "@/shared/api/account-route";

export async function GET(request: Request) {
  return accountRoute<MedalCatalog>(request, "/medals");
}
