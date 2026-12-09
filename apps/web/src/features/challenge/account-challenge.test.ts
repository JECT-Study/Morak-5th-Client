import { describe, expect, it, vi } from "vitest";

vi.mock("@/shared/api/account-route", () => ({ accountRoute: vi.fn() }));
import { GET } from "@/app/api/challenges/[id]/account/route";
import { accountRoute } from "@/shared/api/account-route";

describe("계정별 챌린지 상세 BFF", () => {
  it("요청 계정을 확인하는 공통 경로로 상세를 전달한다", async () => {
    const request = new Request("http://localhost/api/challenges/12/account", {
      headers: { "x-morak-user-id": "7" },
    });
    await GET(request, { params: Promise.resolve({ id: "12" }) });
    expect(accountRoute).toHaveBeenCalledWith(request, "/challenges/12");
  });
});
