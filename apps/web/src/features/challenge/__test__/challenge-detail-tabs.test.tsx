import type { PropsWithChildren } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import ChallengeDetailTabs from "../components/challenge-detail/challenge-detail-tabs";

// 팀원 탭을 선택한 상태에서 실제 팀원 목록을 렌더링한다.
vi.mock("@/shared/ui/tabs", async (importOriginal) => {
  const tabs = await importOriginal<typeof import("@/shared/ui/tabs")>();
  return {
    ...tabs,
    Tabs: ({ children }: PropsWithChildren) => (
      <tabs.Tabs defaultValue="members">{children}</tabs.Tabs>
    ),
  };
});
vi.mock("@/features/participation-request/components/requests-entry-card", () => ({
  RequestsEntryCard: () => null,
}));
vi.mock("@/features/certification/components/certification-feed", () => ({ default: () => null }));
const identity = vi.hoisted(() => vi.fn());
vi.mock("@/features/chat/use-chat-list", () => ({ useChatIdentity: identity }));
vi.mock("@/features/records/use-records", () => ({
  useMemberRecords: () => ({ data: [] }),
}));

function renderMembers(isParticipant = true) {
  return renderToStaticMarkup(
    <ChallengeDetailTabs
      isParticipant={isParticipant}
      members={[
        { id: 1, nickname: "모락이", role: "owner" },
        { id: 2, nickname: "고구마깡", role: "subOwner" },
        { id: 3, nickname: "감자깡", role: "member" },
      ]}
      certification={{ challengeId: "42", canCertify: false, reviewedByStaff: false }}
      intro={{
        description: null,
        startDate: "2026-10-20",
        endDate: "2026-11-16",
        certificationTime: "매일 23:59까지",
        commonMission: "기상 인증",
        capacity: 10,
        memberCount: 3,
        pointAmount: 0,
      }}
    />,
  );
}

describe("챌린지 상세 팀원 탭 프로필 진입", () => {
  it.each([
    [1, "모락이", "팀원 3명"],
    [2, "고구마깡", "팀원 3명"],
    [3, "감자깡", "전체"],
  ])("%s번 참여자는 본인을 포함한 모든 행에서 프로필을 열 수 있다", (userId, nickname, heading) => {
    identity.mockReturnValue({ isFetchedAfterMount: true, data: { userId } });
    const html = renderMembers();
    expect(html).toContain(heading);
    expect(html).toContain(`aria-label="${nickname} (나)`);
    expect(html.match(/프로필 보기"/g)).toHaveLength(3);
    expect(html.match(/text-icon-sub/g)).toHaveLength(3);
  });

  it.each([
    { isParticipant: false, isFetchedAfterMount: true, isError: false },
    { isParticipant: true, isFetchedAfterMount: false, isError: false },
    { isParticipant: true, isFetchedAfterMount: true, isError: true },
  ])(
    "미참여 또는 계정 미확인 시 캐시가 있어도 프로필 버튼을 숨긴다 ($isParticipant, $isFetchedAfterMount, $isError)",
    ({ isParticipant, ...flags }) => {
      identity.mockReturnValue({ ...flags, data: { userId: 1 } });
      const html = renderMembers(isParticipant);
      expect(html).toContain("모락이");
      expect(html).not.toContain("프로필 보기");
      expect(html).not.toContain("(나)");
    },
  );
});
