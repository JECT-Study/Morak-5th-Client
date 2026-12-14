import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("./refresh", () => ({ REFRESH_URL: "/api/auth/refresh", refreshOnce: vi.fn() }));
import { request } from "./client";
import { refreshOnce } from "./refresh";
const fetchMock = vi.fn();
const response = (status: number) =>
  new Response(
    JSON.stringify(
      status === 200
        ? { success: true, data: "ok" }
        : { success: false, error: { code: "AUTH", message: "로그인" } },
    ),
    { status },
  );
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  vi.mocked(refreshOnce).mockReset();
});
describe("만료 세션 재시도", () => {
  it.each(["/api/challenges?size=20", "/api/challenges/categories", "/api/challenges/123"])(
    "%s 공개 조회는 재발급 실패 후 다시 보낸다",
    async (url) => {
      fetchMock.mockResolvedValueOnce(response(401)).mockResolvedValueOnce(response(200));
      vi.mocked(refreshOnce).mockResolvedValue(false);
      expect(await request(url)).toBe("ok");
      expect(fetchMock).toHaveBeenCalledTimes(2);
    },
  );
  it.each([
    ["/api/challenges/123/members", "GET"],
    ["/api/challenges/by-code", "GET"],
    ["/api/challenges/123", "POST"],
    ["/api/challenges", "POST"],
  ])("%s %s는 재발급 실패 후 재시도하지 않는다", async (url, method) => {
    fetchMock.mockResolvedValue(response(401));
    vi.mocked(refreshOnce).mockResolvedValue(false);
    await expect(request(url, { method })).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("재발급 성공 시 보호 요청도 다시 보낸다", async () => {
    fetchMock.mockResolvedValueOnce(response(401)).mockResolvedValueOnce(response(200));
    vi.mocked(refreshOnce).mockResolvedValue(true);
    expect(await request("/api/challenges/123/members")).toBe("ok");
  });
});
