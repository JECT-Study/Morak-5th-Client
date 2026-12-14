import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));
import { cookies } from "next/headers";
import { backendFetch } from "./backend";

const cookieMock = vi.mocked(cookies);
const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock
    .mockReset()
    .mockResolvedValue(new Response(JSON.stringify({ success: true, data: {}, error: null })));
  cookieMock.mockResolvedValue({ get: () => undefined } as never);
});

describe("선택적 인증", () => {
  it("공개 요청은 토큰 없이 전달하지만 보호 요청은 차단한다", async () => {
    expect((await backendFetch("/challenges", { auth: "optional" })).ok).toBe(true);
    expect(new Headers(fetchMock.mock.calls[0][1].headers).has("Authorization")).toBe(false);
    expect((await backendFetch("/challenges/1/members")).status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("로그인 요청에는 토큰을 전달한다", async () => {
    cookieMock.mockResolvedValue({ get: () => ({ value: "valid" }) } as never);
    await backendFetch("/challenges/1", { auth: "optional" });
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get("Authorization")).toBe(
      "Bearer valid",
    );
  });
});
