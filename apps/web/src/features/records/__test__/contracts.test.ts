import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchMemberRecord,
  fetchMemberRecords,
  fetchMyMedals,
  fetchMyRecords,
  fetchUserMedals,
  fetchWoodBalance,
  fetchWoodLedger,
} from "../records-api";

afterEach(() => vi.unstubAllGlobals());

describe("기록 API 계약", () => {
  it("각 BFF 경로와 계정 식별자, 장작 커서를 전달한다", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementation(
        async () => new Response(JSON.stringify({ success: true, data: {}, error: null })),
      );
    vi.stubGlobal("fetch", fetchMock);
    await fetchMyRecords(5);
    await fetchMyMedals(5);
    await fetchUserMedals(5, 9);
    await fetchMemberRecord(5, 12, 9);
    await fetchMemberRecords(5, 12);
    await fetchWoodBalance(5);
    await fetchWoodLedger(5, 42);
    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      "/api/users/me/records",
      "/api/users/me/medals",
      "/api/users/9/medals",
      "/api/challenges/12/members/9/record",
      "/api/challenges/12/members/records",
      "/api/woods/me/balance",
      "/api/woods/me/transactions?limit=20&before=42",
    ]);
    for (const [, options] of fetchMock.mock.calls)
      expect(options.headers).toEqual({ "x-morak-user-id": "5" });
  });

  it("팀원 기록의 권한 오류를 빈 기록으로 바꾸지 않는다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: false,
            data: null,
            error: { code: "CERTIFICATION_FEED_NOT_MEMBER", message: "권한 없음" },
          }),
          { status: 403 },
        ),
      ),
    );
    await expect(fetchMemberRecord(5, 12, 9)).rejects.toMatchObject({
      status: 403,
      code: "CERTIFICATION_FEED_NOT_MEMBER",
    });
  });
});
