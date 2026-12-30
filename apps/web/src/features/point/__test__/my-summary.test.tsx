import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import { ApiError } from "@/shared/api/client";

import MySummary from "../components/my-summary";

const mocks = vi.hoisted(() => ({ identity: {} as Record<string, unknown> }));
const query = (data: unknown) => ({ data, isError: false, isPending: false, error: null });

vi.mock("@/features/chat/use-chat-list", () => ({ useChatIdentity: () => mocks.identity }));
vi.mock("@/features/profile/use-user-profile", () => ({
  useUserProfile: () =>
    query({
      userId: 7,
      nickname: "고구마깡",
      profileImageUrl: null,
      bio: "아자아자",
      profileLinkUrl: null,
      interests: ["STUDY"],
    }),
}));
vi.mock("@/features/records/use-records", () => ({
  useMyRecords: () =>
    query({
      certificationRate: 86,
      morakiStage: 4,
      hasCertificationRecord: true,
      completedCount: 1,
      midwayFailCount: 3,
    }),
  useUserMedals: () => query({ medals: [] }),
}));
vi.mock("../use-point-ledger", () => ({
  usePointLedger: () => query({ pages: [{ balance: 4250 }] }),
}));
vi.mock("@/features/challenge/components/pending-applications", () => ({
  default: () => <div>승인 대기</div>,
}));

beforeEach(() => {
  mocks.identity = { data: { userId: 7 }, isError: false, isFetchedAfterMount: true };
});

it("프로필, 개인 기록, 메달, 포인트, 챌린지 기록, 승인 대기 순서로 보인다", () => {
  const html = renderToStaticMarkup(<MySummary />);
  const order = [
    "고구마깡",
    "아자아자",
    "내 정보 수정",
    "관심 분야",
    "개인 기록",
    "획득 메달",
    'href="/my/points"',
    "챌린지 기록 보기",
    "승인 대기",
  ].map((text) => html.indexOf(text));
  expect(order).not.toContain(-1);
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(html).not.toContain("프로필 사진 변경");
});

it("비로그인이면 로그인 안내를, 다른 오류면 다시 시도를 보인다", () => {
  const fail = (status: number) => ({ isError: true, error: new ApiError(status, "", "오류") });
  mocks.identity = fail(401);
  const guest = renderToStaticMarkup(<MySummary />);
  expect(guest).toContain("로그인이 필요해요!");
  expect(guest).toContain('href="/login"');
  mocks.identity = fail(500);
  const broken = renderToStaticMarkup(<MySummary />);
  expect(broken).toContain("다시 시도");
  expect(broken).not.toContain("로그인이 필요해요!");
});
