"use client";

import { useRef } from "react";

import CertificationFeed from "@/features/certification/components/certification-feed";
import { useStoryHistory } from "@/features/certification/use-story-history";
import { MemberProfile } from "@/features/chat/components/member-profile";
import { useChatIdentity } from "@/features/chat/use-chat-list";
import { RequestsEntryCard } from "@/features/participation-request/components/requests-entry-card";
import { useMemberRecords } from "@/features/records/use-records";
import { ApiError } from "@/shared/api/client";
import { LockIcon } from "@/shared/ui/icons";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import IntroTab, { type ChallengeIntroData } from "./intro-tab";
import MembersTab, {
  canViewCompletions,
  type ChallengeMember,
  type CompletionView,
  type MemberCompletion,
} from "./members-tab";

const TABS = [
  { value: "intro", label: "소개" },
  { value: "certification", label: "인증" },
  { value: "members", label: "팀원" },
] as const;

type ChallengeDetailTabsProps = {
  intro: ChallengeIntroData;
  /** 팀원 목록. 참가자 API가 나오기 전에는 없어서 준비 중 안내를 보여 준다. */
  members?: ChallengeMember[];
  /** 시작 전(모집 중·시작 보류)이면 true. 인증 탭에 시작 후 열린다는 안내를 보여 준다. */
  notStarted?: boolean;
  isParticipant: boolean;
  /** 시작 후 인증 탭(인증 피드)에 필요한 값 */
  certification: {
    challengeId: string;
    /** 진행 중이고 내가 참여 중이면 true(내 오늘 인증 카드) */
    canCertify: boolean;
    /** 포인트를 건 공개 챌린지라 운영진이 판정하면 true */
    reviewedByStaff: boolean;
  };
};

/**
 * 챌린지 상세 하단 탭(Figma "Tabs": 소개 · 인증 · 팀원). 탭을 누르면 아래 내용이 바뀐다.
 * radix Tabs라 방향키 이동·스크린리더 탭 안내가 기본으로 된다.
 */
export default function ChallengeDetailTabs({
  intro,
  members,
  notStarted = false,
  isParticipant,
  certification,
}: ChallengeDetailTabsProps) {
  return (
    <Tabs defaultValue="intro">
      <TabsList className="bg-surface-primary border-line sticky top-[calc(var(--safe-area-top)+48px)] z-10 px-4">
        {TABS.map(({ value, label }) => (
          <TabsTrigger
            key={value}
            value={value}
            className="text-title-0 font-title text-fg-neutral data-[state=active]:border-line-brand data-[state=active]:text-fg-brand data-[state=active]:font-title border-b-[2.5px]"
          >
            {label}
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value="certification">
        {!isParticipant ? (
          <p className="text-fg-tertiary py-16 text-center">참여하면 팀원의 인증을 볼 수 있어요.</p>
        ) : notStarted ? (
          <CertificationLocked startDate={intro.startDate} />
        ) : (
          <CertificationFeed
            {...certification}
            startDate={intro.startDate}
            endDate={intro.endDate}
          />
        )}
      </TabsContent>
      <TabsContent value="members">
        <RequestsEntryCard challengeId={certification.challengeId} isParticipant={isParticipant} />
        {members ? (
          isParticipant ? (
            <ParticipantMembers members={members} challengeId={Number(certification.challengeId)} />
          ) : (
            <MembersTab members={members} memberCount={members.length} />
          )
        ) : (
          <TabPlaceholder name="팀원" />
        )}
      </TabsContent>
      <TabsContent value="intro">
        <IntroTab {...intro} />
      </TabsContent>
    </Tabs>
  );
}

function ParticipantMembers({
  members,
  challengeId,
}: {
  members: ChallengeMember[];
  challengeId: number;
}) {
  const identity = useChatIdentity();
  const viewer =
    identity.isFetchedAfterMount && !identity.isError ? identity.data?.userId : undefined;
  const isManager = canViewCompletions(members, viewer);
  const records = useMemberRecords(viewer ?? 0, challengeId, isManager);
  const accountChanged =
    records.error instanceof ApiError && records.error.code === "ACCOUNT_CHANGED";
  const canOpenProfile = viewer !== undefined && !accountChanged;
  const profileHistory = useStoryHistory<number>();
  const profileTrigger = useRef<HTMLButtonElement>(null);
  const openMember = (targetId: number, button: HTMLButtonElement) => {
    profileTrigger.current = button;
    profileHistory.open(targetId);
  };
  const completion: CompletionView | undefined = !isManager
    ? undefined
    : records.isPending
      ? { status: "loading" }
      : records.isError
        ? {
            status: "error",
            message: accountChanged
              ? "계정이 변경됐어요. 화면을 새로고침해 주세요."
              : "인증 현황을 불러오지 못했어요.",
            actionLabel: accountChanged ? "화면 새로고침" : "다시 시도",
            onRetry: () => (accountChanged ? window.location.reload() : void records.refetch()),
          }
        : {
            status: "ready",
            byUserId: Object.fromEntries(
              records.data.map((record): [number, MemberCompletion] => [
                record.userId,
                {
                  rate: record.certificationRate,
                  approvedCount: record.approvedCount,
                  totalCount: record.totalCount,
                  currentStreak: record.currentStreak,
                },
              ]),
            ),
          };
  return (
    <>
      <MembersTab
        members={members.map((member) => ({ ...member, isMe: member.id === viewer }))}
        memberCount={members.length}
        completion={completion}
        onOpenMember={canOpenProfile ? openMember : undefined}
      />
      {canOpenProfile && profileHistory.story !== null && (
        <MemberProfile
          viewerId={viewer}
          challengeId={challengeId}
          targetId={profileHistory.story}
          onClose={profileHistory.close}
          restoreFocus={() => profileTrigger.current?.focus()}
        />
      )}
    </>
  );
}

function TabPlaceholder({ name }: { name: string }) {
  return (
    <p className="text-label-md font-label-normal text-fg-quaternary py-16 text-center">
      {name} 탭은 준비 중이에요.
    </p>
  );
}

/** "2026-10-26" → "10월 26일" */
const toMonthDay = (date: string) => {
  const [, month, day] = date.split("-").map(Number);
  return `${month}월 ${day}일`;
};

/** 시작 전 인증 탭. Figma "챌린지 상세 (진행중 x)· 인증 탭" */
function CertificationLocked({ startDate }: { startDate: string }) {
  return (
    <div className="px-6 pt-6">
      <div className="rounded-12 flex items-center gap-3 px-4 py-3">
        <span className="bg-surface-tertiary flex size-10 shrink-0 items-center justify-center rounded-full">
          <LockIcon aria-hidden className="text-fg-secondary size-6" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-body-sm font-body-normal text-fg-primary">
            인증은 챌린지 시작 후에 열려요.
          </p>
          <p className="text-label-sm text-fg-tertiary">
            {toMonthDay(startDate)} 시작 · 인증 탭이 자동으로 활성화돼요.
          </p>
        </div>
      </div>
    </div>
  );
}
