import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { recordKeys } from "../use-records";

describe("기록 캐시", () => {
  it("모든 개인 데이터와 팀원 기록을 조회 계정별로 격리한다", () => {
    const client = new QueryClient();
    const keys = [
      recordKeys.myRecords,
      recordKeys.myMedals,
      recordKeys.catalog,
      recordKeys.woodBalance,
      recordKeys.woodLedger,
      (viewer: number) => recordKeys.userMedals(viewer, 9),
      (viewer: number) => recordKeys.member(viewer, 12, 9),
    ];
    for (const key of keys) {
      client.setQueryData(key(1), "첫 계정");
      expect(client.getQueryData(key(2))).toBeUndefined();
      client.setQueryData(key(2), "둘째 계정");
      expect(client.getQueryData(key(1))).toBe("첫 계정");
    }
    client.clear();
  });
});
