import type { MyRecords } from "@/features/records/types";
import { accountRoute } from "@/shared/api/account-route";

export async function GET(request: Request) {
  return accountRoute<MyRecords>(request, "/users/me/records");
}
