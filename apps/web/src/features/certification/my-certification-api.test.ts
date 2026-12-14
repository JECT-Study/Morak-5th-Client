import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchMyCertificationRecord } from "./my-certification-api";
import { myCertificationRecordKey } from "./use-my-certification-record";

afterEach(() => vi.unstubAllGlobals());

describe("내 인증 기록 계약", () => {
  it("계정과 챌린지별로 캐시를 구분하고 계정 식별자를 BFF에 보낸다", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ success: true, data: { days: [] } })));
    vi.stubGlobal("fetch", fetchMock);
    await fetchMyCertificationRecord(7, "12");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/challenges/12/certifications/me");
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ "x-morak-user-id": "7" });
    expect(myCertificationRecordKey(7, "12")).not.toEqual(myCertificationRecordKey(8, "12"));
    expect(myCertificationRecordKey(7, "12")).not.toEqual(myCertificationRecordKey(7, "13"));
  });

  it("퇴장자 권한 오류를 빈 목록으로 처리하지 않는다", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ success: false, error: { code: "FORBIDDEN", message: "권한 없음" } }),
            { status: 403 },
          ),
        ),
    );
    await expect(fetchMyCertificationRecord(7, "12")).rejects.toMatchObject({ status: 403 });
  });
});
