import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchChatRooms, markChatRead } from "../chat-api";

afterEach(() => vi.unstubAllGlobals());

describe("채팅방 목록과 읽음 계약", () => {
  it("종료 탭과 표시한 마지막 메시지 ID를 BFF로 전달한다", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementation(
        async () =>
          new Response(JSON.stringify({ success: true, data: {}, error: null }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);
    await fetchChatRooms("ENDED", undefined, "운동 & 공부");
    await markChatRead(12, 101);
    expect(fetchMock.mock.calls[0][0]).toBe(
      "/api/chat/rooms?status=ENDED&q=%EC%9A%B4%EB%8F%99+%26+%EA%B3%B5%EB%B6%80",
    );
    expect(fetchMock.mock.calls[1][0]).toBe("/api/challenges/12/chat/read");
    expect(fetchMock.mock.calls[1][1]).toMatchObject({
      method: "PUT",
      body: JSON.stringify({ lastReadMessageId: 101 }),
    });
  });

  it("읽음 권한 오류를 숨기지 않는다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: false,
            data: null,
            error: { code: "CHAT_001", message: "참가자가 아니에요" },
          }),
          { status: 403 },
        ),
      ),
    );
    await expect(markChatRead(12, 101)).rejects.toMatchObject({
      status: 403,
      code: "CHAT_001",
    });
  });
});
