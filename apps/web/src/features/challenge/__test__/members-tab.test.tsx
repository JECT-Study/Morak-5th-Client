import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import MembersTab, {
  canViewCompletions,
  sortByCompletionRate,
  type ChallengeMember,
  type MemberCompletion,
} from "../components/challenge-detail/members-tab";

const members: ChallengeMember[] = [
  { id: 1, nickname: "모락이", role: "owner" },
  { id: 2, nickname: "고구마깡", role: "subOwner", isMe: true },
  { id: 3, nickname: "감자깡", role: "member" },
  { id: 4, nickname: "양파깡", role: "member" },
];
const byUserId: Record<number, MemberCompletion> = {
  1: { rate: 50, approvedCount: 5, totalCount: 10, currentStreak: 2 },
  2: { rate: 80, approvedCount: 8, totalCount: 10, currentStreak: 5 },
  3: { rate: null, approvedCount: 0, totalCount: 0, currentStreak: 0 },
};

const render = (props: Partial<Parameters<typeof MembersTab>[0]> = {}) =>
  renderToStaticMarkup(
    <MembersTab
      members={members}
      memberCount={members.length}
      onOpenMember={() => {}}
      completion={{ status: "ready", byUserId }}
      {...props}
    />,
  );

describe("팀원 인증 현황", () => {
  it("방장·부방장만 볼 수 있다", () => {
    expect(canViewCompletions(members, 1)).toBe(true);
    expect(canViewCompletions(members, 2)).toBe(true);
    expect(canViewCompletions(members, 3)).toBe(false);
    expect(canViewCompletions(members, undefined)).toBe(false);
  });

  it("인증률 높은 순으로, 인증률이 없으면 맨 뒤에 합류 순서대로 둔다", () => {
    expect(sortByCompletionRate(members, byUserId).map((member) => member.id)).toEqual([
      2, 1, 3, 4,
    ]);
  });

  it("행 버튼 이름에 인증률·연속 일수·인증 일수를 담는다", () => {
    const html = render();
    expect(html).toContain(
      'aria-label="고구마깡 (나), 인증률 80%, 5일 연속, 8/10일 인증. 프로필 보기"',
    );
    expect(html).toContain(
      'aria-label="감자깡, 인증률 집계 전, 0일 연속, 0/0일 인증. 프로필 보기"',
    );
    expect(html).not.toContain('role="progressbar"');
  });

  it("인증률이 없으면 '-'와 빈 막대를 보여 준다", () => {
    const html = render();
    const row = html.slice(html.indexOf("감자깡, 인증률"), html.indexOf("양파깡"));
    expect(row).toContain("width:0%");
    expect(row).toContain(">-</span>");
  });

  it("본인은 막대와 인증률을 브랜드 색으로 강조한다", () => {
    const html = render();
    const mine = html.slice(html.indexOf("고구마깡 (나), 인증률"), html.indexOf("모락이, 인증률"));
    expect(mine).toContain("bg-surface-brand");
    expect(mine).toContain("text-fg-brand");
    const other = html.slice(html.indexOf("모락이, 인증률"), html.indexOf("감자깡, 인증률"));
    expect(other).toContain("bg-primary-300");
    expect(other).not.toContain("text-fg-brand");
  });

  it("기록이 없는 팀원은 메타 줄을 그리지 않는다", () => {
    const html = render();
    const row = html.slice(html.indexOf('aria-label="양파깡, 인증률'));
    expect(row).toContain('aria-label="양파깡, 인증률 집계 전. 프로필 보기"');
    expect(row).not.toContain("일 연속");
  });

  it("불러오는 중에는 일반 목록 대신 뼈대를 보여 준다", () => {
    const html = render({ completion: { status: "loading" } });
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("팀원 4명");
    expect(html).not.toContain("전체");
  });

  it("실패하면 안내와 다시 시도를 기존 목록 위에 보여 준다", () => {
    const html = render({
      completion: {
        status: "error",
        message: "인증 현황을 불러오지 못했어요.",
        actionLabel: "다시 시도",
        onRetry: () => {},
      },
    });
    expect(html).toContain('role="alert"');
    expect(html).toContain("다시 시도");
    expect(html.indexOf("인증 현황을 불러오지 못했어요.")).toBeLessThan(html.indexOf("전체"));
    expect(html).toContain('aria-label="고구마깡 (나) 님의 프로필 보기"');
  });
});
