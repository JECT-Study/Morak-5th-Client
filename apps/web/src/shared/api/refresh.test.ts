import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchMock = vi.fn();

const load = async () => {
  vi.resetModules();
  return import("./refresh");
};

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});

describe("재발급 한 번만", () => {
  it("재발급이 401이면 세션이 없다고 보고 다시 보내지 않는다", async () => {
    const { refreshOnce } = await load();
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
    expect(await refreshOnce()).toBe(false);
    expect(await refreshOnce()).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("서버 오류·네트워크 오류는 다음에 다시 시도한다", async () => {
    const { refreshOnce } = await load();
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 502 }));
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }));
    expect(await refreshOnce()).toBe(false);
    expect(await refreshOnce()).toBe(false);
    expect(await refreshOnce()).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("동시에 불리면 한 번만 보낸다", async () => {
    const { refreshOnce } = await load();
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
    expect(await Promise.all([refreshOnce(), refreshOnce()])).toEqual([true, true]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("401일 때만 세션이 없다고 보고, 네트워크 오류는 세션이 남았다고 본다", async () => {
    const { refreshOnce, isSessionGone } = await load();
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    expect(await refreshOnce()).toBe(false);
    expect(isSessionGone()).toBe(false);
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));
    expect(await refreshOnce()).toBe(false);
    expect(isSessionGone()).toBe(true);
  });

  it("응답 없이 멈춘 재발급은 시간 초과로 끝내고 다음에 다시 시도한다", async () => {
    vi.useFakeTimers();
    try {
      const { refreshOnce, isSessionGone } = await load();
      // 바뀌기 전 네트워크에 묶여 응답이 오지 않는 요청(abort되면 실패)
      fetchMock.mockImplementationOnce(
        (_url: string, init: RequestInit) =>
          new Promise((_, reject) =>
            init.signal?.addEventListener("abort", () =>
              reject(new DOMException("", "AbortError")),
            ),
          ),
      );
      const pending = refreshOnce();
      await vi.advanceTimersByTimeAsync(15_000);
      expect(await pending).toBe(false);
      expect(isSessionGone()).toBe(false);

      fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }));
      expect(await refreshOnce()).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
