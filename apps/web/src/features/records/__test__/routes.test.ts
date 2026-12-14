import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/shared/api/account-route", () => ({ accountRoute: vi.fn(async () => new Response()) }));
import { accountRoute } from "@/shared/api/account-route";
import { GET as member } from "@/app/api/challenges/[id]/members/[userId]/record/route";
import { GET as members } from "@/app/api/challenges/[id]/members/records/route";
import { GET as ledger } from "@/app/api/woods/me/transactions/route";

describe("BFF 경로", () => {
  it("팀원 식별자와 챌린지 식별자를 서버에 전달한다", async () => {
    const request = new Request("http://localhost/api/challenges/12/members/9/record");
    await member(request, { params: Promise.resolve({ id: "12", userId: "9" }) });
    expect(accountRoute).toHaveBeenLastCalledWith(request, "/challenges/12/members/9/record");
  });
  it("팀원 인증 현황을 챌린지 식별자로 요청한다", async () => {
    const request = new Request("http://localhost/api/challenges/12/members/records");
    await members(request, { params: Promise.resolve({ id: "12" }) });
    expect(accountRoute).toHaveBeenLastCalledWith(request, "/challenges/12/members/records");
  });
  it("장작 내역에서 허용된 커서와 크기만 전달한다", async () => {
    const request = new NextRequest(
      "http://localhost/api/woods/me/transactions?before=42&limit=20&other=ignored",
    );
    await ledger(request);
    expect(accountRoute).toHaveBeenLastCalledWith(
      request,
      "/woods/me/transactions?before=42&limit=20",
    );
  });
});
