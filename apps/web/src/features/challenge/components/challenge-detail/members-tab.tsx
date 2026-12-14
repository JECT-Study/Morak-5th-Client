import { ChevronRight } from "lucide-react";
import type { ComponentProps } from "react";

import { Avatar } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";

export type MemberRole = "owner" | "subOwner" | "member";

export type ChallengeMember = {
  id: number;
  nickname: string;
  imageUrl?: string | null;
  role: MemberRole;
  /** 로그인한 사용자 본인이면 이름 뒤에 "(나)"를 붙인다 */
  isMe?: boolean;
};

/** 팀원별 인증 현황(GET /challenges/{id}/members/records). rate는 지난 인증 의무일이 없으면 null */
export type MemberCompletion = {
  rate: number | null;
  approvedCount: number;
  totalCount: number;
  currentStreak: number;
};

type MembersTabProps = {
  members: ChallengeMember[];
  memberCount: number;
  onOpenMember?: (id: number, trigger: HTMLButtonElement) => void;
  /** 있으면 방장 화면의 팀원 인증 현황(Figma "Team Completion Rates")으로 보여 준다. 키는 userId */
  completions?: Record<number, MemberCompletion>;
};

/** 역할 배지: 방장은 채움, 부방장은 옅은 채움, 참여자는 테두리 */
const ROLE_BADGE: Record<
  MemberRole,
  { label: string; variant: ComponentProps<typeof Badge>["variant"] }
> = {
  owner: { label: "방장", variant: "brand" },
  subOwner: { label: "부방장", variant: "subtle" },
  member: { label: "참여자", variant: "outline" },
};

/** 챌린지 상세 "팀원" 탭(Figma "팀원" + "member list"). 인원 수와 팀원 목록을 보여준다. */
export default function MembersTab({
  members,
  memberCount,
  onOpenMember,
  completions,
}: MembersTabProps) {
  if (completions) {
    return (
      <div className="bg-surface-primary flex flex-col">
        <p className="text-title-1 font-title text-fg-secondary px-4 pt-5">팀원 {memberCount}명</p>
        <ul className="flex flex-col px-4 pt-2 pb-4">
          {members.map((member) => (
            <CompletionRow
              key={member.id}
              {...member}
              completion={completions[member.id]}
              onOpenMember={onOpenMember}
            />
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="bg-surface-primary flex flex-col">
      <p className="text-fg-secondary flex items-center justify-between px-4 pt-5">
        <span className="text-title-1 font-title">전체</span>
        <span className="text-title-0 font-title">{memberCount}명</span>
      </p>

      <div className="p-4">
        {members.length === 0 ? (
          <p className="text-fg-tertiary py-12 text-center">표시할 팀원이 없어요.</p>
        ) : (
          <ul className="bg-surface-primary flex flex-col gap-4">
            {members.map((member) => (
              <MemberRow key={member.id} {...member} onOpenMember={onOpenMember} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function MemberRow({
  id,
  nickname,
  role,
  isMe,
  imageUrl,
  onOpenMember,
}: ChallengeMember & Pick<MembersTabProps, "onOpenMember">) {
  const badge = ROLE_BADGE[role];
  return (
    <li className="flex min-h-12 items-center gap-8">
      {onOpenMember ? (
        <button
          type="button"
          onClick={(event) => onOpenMember(id, event.currentTarget)}
          aria-label={`${nickname} 님의 기록 보기`}
          className="focus-visible:ring-line-focus rounded-12 flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:ring-2 focus-visible:outline-none"
        >
          <Avatar variant="chat" imageUrl={imageUrl} className="size-10" />
          <span className="text-label-lg font-label-normal text-fg-primary truncate">
            {nickname}
            {isMe && " (나)"}
          </span>
          {role !== "member" && (
            <Badge variant={badge.variant} size="sm">
              {badge.label}
            </Badge>
          )}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar variant="chat" imageUrl={imageUrl} className="size-10" />
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-label-lg font-label-normal text-fg-primary truncate">
              {nickname}
              {isMe && " (나)"}
            </span>
            {role !== "member" && (
              <Badge variant={badge.variant} size="sm">
                {badge.label}
              </Badge>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

/** 팀원 인증 현황 한 줄(Figma "Team completion rate/"). 본인은 막대·인증률을 브랜드 색으로 강조한다. */
function CompletionRow({
  id,
  nickname,
  role,
  isMe,
  imageUrl,
  completion,
  onOpenMember,
}: ChallengeMember & { completion?: MemberCompletion } & Pick<MembersTabProps, "onOpenMember">) {
  const badge = ROLE_BADGE[role];
  const rate = completion?.rate ?? null;
  const content = (
    <>
      <Avatar variant="chat" imageUrl={imageUrl} className="size-10" />
      <span className="flex min-w-0 flex-1 flex-col pr-3.5 pl-3">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="text-title-0 font-title text-fg-primary truncate">
            {nickname}
            {isMe && " (나)"}
          </span>
          {role !== "member" && (
            <Badge variant={badge.variant} size="sm">
              {badge.label}
            </Badge>
          )}
        </span>
        <span className="pt-2 pb-1.5">
          <span
            role="progressbar"
            aria-label={`${nickname} 님 인증률`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={rate ?? 0}
            className="bg-surface-tertiary rounded-4 block h-[7px] overflow-hidden"
          >
            <span
              className={`rounded-4 block h-full ${isMe ? "bg-surface-brand" : "bg-primary-300"}`}
              style={{ width: `${rate ?? 0}%` }}
            />
          </span>
        </span>
        {completion && (
          <span className="text-caption text-fg-secondary flex items-center gap-0.5">
            <span>{completion.currentStreak}일 연속</span>
            <span aria-hidden>·</span>
            <span>
              {completion.approvedCount}/{completion.totalCount}일 인증
            </span>
          </span>
        )}
      </span>
      <span className="flex shrink-0 items-center gap-1">
        <span
          className={`text-title-1 font-title min-w-10 text-right ${isMe ? "text-fg-brand" : "text-fg-primary"}`}
        >
          {rate === null ? "-" : `${rate}%`}
        </span>
        {onOpenMember && <ChevronRight aria-hidden className="text-icon-sub size-4" />}
      </span>
    </>
  );
  return (
    <li className="border-line-subtle border-b">
      {onOpenMember ? (
        <button
          type="button"
          onClick={(event) => onOpenMember(id, event.currentTarget)}
          aria-label={`${nickname} 님의 기록 보기`}
          className="focus-visible:ring-line-focus flex w-full items-center py-4 text-left focus-visible:ring-2 focus-visible:outline-none"
        >
          {content}
        </button>
      ) : (
        <div className="flex items-center py-4">{content}</div>
      )}
    </li>
  );
}
