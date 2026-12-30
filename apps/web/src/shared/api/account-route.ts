import type { MyUserInfo } from "@/features/auth/types";

import { backendFetch, toRouteResponse } from "./backend";

/** 요청을 시작한 계정과 쿠키의 계정이 다른 경우 개인 응답을 캐시에 넣지 않는다. */
export async function accountRoute<T>(
  request: Request,
  path: string,
  init?: { method: "POST" | "PUT"; json: unknown },
) {
  const expected = request.headers.get("x-morak-user-id");
  if (!expected || !/^[1-9]\d*$/.test(expected)) {
    return toRouteResponse<T>({
      ok: false,
      status: 400,
      error: { code: "ACCOUNT_REQUIRED", message: "계정을 확인해 주세요." },
    });
  }
  const identity = await backendFetch<MyUserInfo>("/users/me");
  if (!identity.ok) return toRouteResponse(identity);
  if (String(identity.data.userId) !== expected) {
    return toRouteResponse<T>({
      ok: false,
      status: 403,
      error: { code: "ACCOUNT_CHANGED", message: "계정이 변경됐어요. 다시 시도해 주세요." },
    });
  }
  return toRouteResponse(
    (await init) ? await backendFetch<T>(path, init) : await backendFetch<T>(path),
  );
}
