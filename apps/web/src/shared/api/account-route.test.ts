import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./backend", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./backend")>();
  return { ...actual, backendFetch: vi.fn() };
});

import { accountRoute } from "./account-route";
import { backendFetch } from "./backend";

const fetchMock = vi.mocked(backendFetch);
const req = (id?: string) =>
  new Request("http://localhost/api/test", { headers: id ? { "x-morak-user-id": id } : {} });

beforeEach(() => fetchMock.mockReset());

describe("개인 API 계정 확인", () => {
  it("계정 식별자가 없거나 일치하지 않으면 개인 API를 호출하지 않는다", async () => {
    expect((await accountRoute(req(), "/woods/me/balance")).status).toBe(400);
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, data: { userId: 8 } });
    const response = await accountRoute(req("7"), "/woods/me/balance");
    expect(response.status).toBe(403);
    expect((await response.json()).error.code).toBe("ACCOUNT_CHANGED");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("일치하는 계정에만 서버 응답을 전달하고 권한 오류와 no-store를 유지한다", async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: true, status: 200, data: { userId: 7 } })
      .mockResolvedValueOnce({
        ok: false,
        status: 403,
        error: { code: "FORBIDDEN", message: "권한 없음" },
      });
    const response = await accountRoute(req("7"), "/challenges/12/members/9/record");
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/challenges/12/members/9/record");
    expect(response.status).toBe(403);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect((await response.json()).error.code).toBe("FORBIDDEN");
  });
});
