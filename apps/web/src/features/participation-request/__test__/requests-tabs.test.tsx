import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ParticipationRequestsScreen from "../components/participation-requests-screen";
import type { ParticipationRequest } from "../types";

let pending: ParticipationRequest[] = [];
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "1" }) }));
vi.mock("@/features/challenge/components/manage-challenge-picker", () => ({
  ManageChallengePicker: () => null,
}));
vi.mock("@/features/challenge/use-challenge", () => ({ useChallenge: () => ({}) }));
vi.mock("../use-participation-requests", () => ({
  useDecideParticipationRequest: () => ({}),
  useParticipationRequests: (_id: string, status: string) => ({
    data: { items: status === "PENDING" ? pending : [] },
    isPending: false,
    error: null,
  }),
}));

const tabs = () =>
  [
    ...renderToStaticMarkup(<ParticipationRequestsScreen />).matchAll(/role="tab"[^>]*>([^<]*)</g),
  ].map(([, label]) => label);

describe("참여 신청 관리 탭", () => {
  beforeEach(() => {
    pending = [];
  });

  it("0건이면 탭 이름만 보인다", () => {
    expect(tabs()).toEqual(["대기중", "처리 완료"]);
  });

  it("신청이 있으면 건수를 붙인다", () => {
    pending = [
      {
        participationId: 1,
        status: "PENDING",
        message: "",
        appliedAt: "2026-12-31T00:00:00Z",
        applicant: { nickname: "찬규" },
      } as unknown as ParticipationRequest,
    ];
    expect(tabs()).toEqual(["대기중 1", "처리 완료"]);
  });
});
