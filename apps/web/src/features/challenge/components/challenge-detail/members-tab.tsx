import type { ComponentProps } from "react";

import { Avatar } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { ArrowDownIcon, ArrowRightIcon } from "@/shared/ui/icons";
import { Skeleton } from "@/shared/ui/skeleton";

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

/** 방장·부방장 화면의 팀원 인증 현황(Figma "Team Completion Rates") 상태. byUserId의 키는 userId */
export type CompletionView =
  | { status: "loading" }
  | { status: "error"; message: string; actionLabel: string; onRetry: () => void }
  | { status: "ready"; byUserId: Record<number, MemberCompletion> };

type MembersTabProps = {
  members: ChallengeMember[];
  memberCount: number;
  onOpenMember?: (id: number, trigger: HTMLButtonElement) => void;
  /** 있으면 인증 현황 화면으로 보여 준다. 실패하면 안내 아래에 기존 목록을 보여 준다. */
  completion?: CompletionView;
};

/** 인증 현황은 방장·부방장만 본다(시안 조회자는 부방장). 서버는 참여 확정자 전원에게 허용한다. */
export const canViewCompletions = (members: ChallengeMember[], viewerId: number | undefined) =>
  viewerId !== undefined &&
  members.some(
    (member) => member.id === viewerId && (member.role === "owner" || member.role === "subOwner"),
  );

/** 인증률 높은 순. 인증률이 없으면 맨 뒤, 같으면 원래(합류) 순서를 지킨다. */
export const sortByCompletionRate = (
  members: ChallengeMember[],
  byUserId: Record<number, MemberCompletion>,
) => {
  const rateOf = (member: ChallengeMember) => byUserId[member.id]?.rate ?? -1;
  return [...members].sort((a, b) => rateOf(b) - rateOf(a));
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
  completion,
}: MembersTabProps) {
  if (completion && completion.status !== "error") {
    return (
      <div className="bg-surface-primary flex flex-col">
        <div className="flex items-center justify-between px-4 pt-[22px]">
          <p className="text-title-1 font-title text-fg-secondary flex min-h-[34px] items-center">
            팀원 {memberCount}명
          </p>
          {/* 시안에 다른 정렬 기준은 없어 현재 적용 중인 순서만 표시한다. */}
          <span className="border-line-subtle text-label-md font-title text-fg-neutral inline-flex h-[34px] w-[123px] items-center justify-center gap-1 rounded-full border">
            인증률 높은 순
            <ArrowDownIcon aria-hidden className="text-icon-disabled size-4" />
          </span>
        </div>
        {completion.status === "loading" ? (
          <ul
            aria-busy="true"
            aria-label="인증 현황을 불러오는 중"
            className="flex flex-col px-4 pt-2 pb-4"
          >
            {members.map((member) => (
              <li key={member.id} className="border-line-subtle flex items-center border-b py-4">
                <Skeleton className="rounded-12 size-10 shrink-0" />
                <div className="flex flex-1 flex-col gap-2 pr-3.5 pl-3">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-[7px] w-full" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
                <Skeleton className="h-6 w-14 shrink-0" />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="flex flex-col px-4 pt-2 pb-4">
            {sortByCompletionRate(members, completion.byUserId).map((member) => (
              <CompletionRow
                key={member.id}
                {...member}
                completion={completion.byUserId[member.id]}
                onOpenMember={onOpenMember}
              />
            ))}
          </ul>
        )}
      </div>
    );
  }
  return (
    <div className="bg-surface-primary flex flex-col">
      {completion?.status === "error" && (
        <div className="flex flex-col items-start gap-2 px-4 pt-5">
          <p role="alert" className="text-body-md text-danger">
            {completion.message}
          </p>
          <Button size="sm" variant="outline" onClick={completion.onRetry}>
            {completion.actionLabel}
          </Button>
        </div>
      )}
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
  const content = (
    <>
      <Avatar variant="chat" imageUrl={imageUrl} className="size-10" />
      <span className="flex min-w-0 items-center gap-2">
        <span className="text-label-lg font-label-normal text-fg-primary truncate">
          {nickname}
          {isMe && " (나)"}
        </span>
        {role !== "member" && (
          <Badge variant={badge.variant} size="sm" className="font-title">
            {badge.label}
          </Badge>
        )}
      </span>
    </>
  );
  return (
    <li>
      {onOpenMember ? (
        <button
          type="button"
          onClick={(event) => onOpenMember(id, event.currentTarget)}
          aria-label={`${nickname}${isMe ? " (나)" : ""} 님의 프로필 보기`}
          className="focus-visible:ring-line-focus rounded-12 flex min-h-12 w-full items-center gap-2 text-left focus-visible:ring-2 focus-visible:outline-none"
        >
          {content}
          <ArrowRightIcon aria-hidden className="text-icon-sub ml-auto size-4 shrink-0" />
        </button>
      ) : (
        <div className="flex min-h-12 items-center gap-2">{content}</div>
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
  const rateText = rate === null ? "-" : `${rate}%`;
  // 버튼 안쪽은 보조기기에 읽히지 않으므로 수치를 버튼 이름에 담는다
  const accessibleName = [
    `${nickname}${isMe ? " (나)" : ""}`,
    `인증률 ${rate === null ? "집계 전" : `${rate}%`}`,
    ...(completion
      ? [
          `${completion.currentStreak}일 연속`,
          `${completion.approvedCount}/${completion.totalCount}일 인증`,
        ]
      : []),
  ].join(", ");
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
            <Badge variant={badge.variant} size="sm" className="font-title">
              {badge.label}
            </Badge>
          )}
        </span>
        <span className="pt-2 pb-1.5">
          <span aria-hidden className="bg-surface-tertiary rounded-4 block h-[7px] overflow-hidden">
            <span
              className={`rounded-4 block h-full ${isMe ? "bg-surface-brand" : "bg-primary-300"}`}
              style={{ width: `${rate ?? 0}%` }}
            />
          </span>
        </span>
        {completion && (
          <span className="text-fg-secondary flex items-center gap-0.5">
            <span className="text-caption">{completion.currentStreak}일 연속</span>
            <span aria-hidden className="text-body-md">
              ·
            </span>
            <span className="text-body-xs">
              {completion.approvedCount}/{completion.totalCount}일 인증
            </span>
          </span>
        )}
      </span>
      <span className="flex shrink-0 items-center gap-1">
        <span
          className={`text-title-1 font-title min-w-10 text-right ${isMe ? "text-fg-brand" : "text-fg-primary"}`}
        >
          <span aria-hidden={rate === null}>{rateText}</span>
          {rate === null && <span className="sr-only">집계 전</span>}
        </span>
        {onOpenMember && <ArrowRightIcon aria-hidden className="text-icon-sub size-4" />}
      </span>
    </>
  );
  return (
    <li className="border-line-subtle border-b">
      {onOpenMember ? (
        <button
          type="button"
          onClick={(event) => onOpenMember(id, event.currentTarget)}
          aria-label={`${accessibleName}. 프로필 보기`}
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
