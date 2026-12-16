import { describe, expect, it, vi } from "vitest";

import { createMissedMessageSync, MISSED_PAGE_SIZE } from "../missed-messages";
import type { ChatMessage } from "../type";

const message = (id: number) => ({ id }) as ChatMessage;
const range = (from: number, count: number) =>
  Array.from({ length: count }, (_, index) => message(from + index));

describe("createMissedMessageSync", () => {
  it("받은 메시지가 없으면(첫 연결) 부르지 않고 false를 돌려준다", async () => {
    const fetchAfter = vi.fn();
    const sync = createMissedMessageSync(fetchAfter, vi.fn(), () => null);

    expect(await sync()).toBe(false);
    expect(fetchAfter).not.toHaveBeenCalled();
  });

  it("마지막 id 이후를 끝까지 불러온다", async () => {
    const fetchAfter = vi
      .fn()
      .mockResolvedValueOnce(range(11, MISSED_PAGE_SIZE))
      .mockResolvedValueOnce(range(111, 3));
    const add = vi.fn();
    const sync = createMissedMessageSync(fetchAfter, add, () => 10);

    expect(await sync()).toBe(true);
    expect(fetchAfter.mock.calls).toEqual([
      [10, MISSED_PAGE_SIZE],
      [110, MISSED_PAGE_SIZE],
    ]);
    expect(add).toHaveBeenCalledTimes(2);
  });

  it("채우다 실패하면 그 사이 새 메시지를 받았어도 다음에 빈 구간부터 다시 채운다", async () => {
    let lastId = 10;
    const fetchAfter = vi
      .fn()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(range(11, 2));
    const sync = createMissedMessageSync(fetchAfter, vi.fn(), () => lastId);

    await expect(sync()).rejects.toThrow("network");
    lastId = 50; // 구독으로 새 메시지를 받음
    await sync();

    expect(fetchAfter).toHaveBeenLastCalledWith(10, MISSED_PAGE_SIZE);
    fetchAfter.mockResolvedValueOnce([]);
    await sync();
    expect(fetchAfter).toHaveBeenLastCalledWith(50, MISSED_PAGE_SIZE); // 다 채운 뒤에는 마지막 id부터
  });
});
