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

type MembersTabProps = {
  members: ChallengeMember[];
  memberCount: number;
  onOpenMember?: (id: number, trigger: HTMLButtonElement) => void;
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
export default function MembersTab({ members, memberCount, onOpenMember }: MembersTabProps) {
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
