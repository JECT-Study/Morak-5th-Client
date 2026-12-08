import type { MyMedals } from "@/features/records/types";
import { accountRoute } from "@/shared/api/account-route";

export async function GET(request: Request) {
  return accountRoute<MyMedals>(request, "/users/me/medals");
}
