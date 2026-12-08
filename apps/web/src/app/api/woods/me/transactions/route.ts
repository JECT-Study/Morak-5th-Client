import type { NextRequest } from "next/server";
import type { WoodLedger } from "@/features/records/types";
import { accountRoute } from "@/shared/api/account-route";

export async function GET(request: NextRequest) {
  const query = new URLSearchParams();
  for (const key of ["before", "limit"]) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) query.set(key, value);
  }
  return accountRoute<WoodLedger>(
    request,
    `/woods/me/transactions${query.size ? `?${query}` : ""}`,
  );
}
