"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import CertificationStory from "@/features/certification/components/certification-story";
import {
  StoryReplyForm,
  useStoryReply,
} from "@/features/certification/components/story-reply-composer";
import { useCertificationFeed } from "@/features/certification/use-certification";
import { useStoryHistory } from "@/features/certification/use-story-history";
import { useChatRoom } from "@/features/chat/use-chat-room";
import { todayKst } from "@/shared/lib/date";

import { useMyInfo } from "@/features/auth/use-my-info";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { CameraIcon, CheckCircleIcon, DraftArrowIcon } from "@/shared/ui/icons";

import { buildTodayMembers } from "../../today-members";
import type { MyChallengeCardData } from "../../types";
import { useChallenge } from "../../use-challenge";
import { ApprovalNotice, ApprovalSteps } from "./approval-status";
import CardProgress from "./card-progress";
import TodayMembers from "./today-members";

type ChallengeCardProps = {
  challenge: MyChallengeCardData;
  /** 시안은 카드마다 배경 그라데이션이 번갈아 바뀐다(주황 → 노랑) */
  tone?: "orange" | "yellow";
  /** 캐러셀에서 현재 카드이거나 바로 옆 카드인지. 이때만 팀원 이름용 상세를 받는다 */
  nearby?: boolean;
  className?: string;
};

/** "2026-10-01", "2026-10-14" → "10.01~10.14" */
const formatCardPeriod = (startDate: string, endDate: string) =>
  `${startDate.slice(5).replace("-", ".")}~${endDate.slice(5).replace("-", ".")}`;

/** 팀원 이름·구성은 자주 바뀌지 않아 홈에서는 5분 동안 다시 받지 않는다 */
const MEMBER_NAMES_STALE_TIME = 5 * 60 * 1000;

/** 시안 배지는 글자 수와 상관없이 폭이 53이다. */
const BADGE_CLASS = "bg-surface-primary/70 text-fg-neutral font-title min-w-[53px] px-1";

const TONE_CLASS = {
  orange: "bg-linear-[161deg] from-challenge-card from-10% to-primary-300 to-96%",
  yellow: "bg-linear-[162deg] from-primary-50 from-6% to-yellow-100 to-97%",
};

/**
 * 홈(내 챌린지) 챌린지 카드. Figma 새 시안 카드 `5518:39332`, 인증완료 `5511:38063`, 승인대기 `7653:34144`(가시안).
 * - 제목 링크가 카드 전체를 덮어 여백을 눌러도 상세로 간다. 버튼과 팀원 칸은 그 위(z-20)에 둔다.
 * - 진행 중: 오늘 인증한 팀원과 [지금 인증하기], 오늘 제출했으면 [인증완료](비활성).
 * - 승인 대기: 신청 3단계, 답변 기한과 보관 포인트, [비슷한 챌린지 보기]. 높이와 버튼 위치는 진행 중 카드와 같다.
 * - 시작 전·결과 집계 중: 진행 바까지만 보인다(오늘 인증 현황이 없다).
 * - '판정하기 N'은 내가 판정할 인증이 있을 때만(방장·부방장) 인증 관리로 보낸다(시안에는 없음, 기존 기능 유지).
 * 팀원 이름은 홈 응답에 없어 상세(GET /challenges/{id})의 participants로 채운다.
 * 카드마다 요청이 생기므로 현재·양옆 카드만 받고, 5분 동안은 다시 받지 않는다.
 */
export default function ChallengeCard({
  challenge,
  tone = "orange",
  nearby = true,
  className,
}: ChallengeCardProps) {
  const history = useStoryHistory<{ userId: number; date: string; submittedAt: string }>();
  const router = useRouter();
  const trigger = useRef<HTMLButtonElement | null>(null);
  const { approval } = challenge;
  const today = challenge.todayCertifications;
  const showMembers = challenge.phase === "IN_PROGRESS" && today !== null;

  const { data: me } = useMyInfo();
  const { data: detail } = useChallenge(String(challenge.id), {
    enabled: showMembers && nearby,
    staleTime: MEMBER_NAMES_STALE_TIME,
  });
  const members = buildTodayMembers(challenge, detail?.participants, me?.userId);
  const submitted = challenge.myTodayStatus !== null;
  const showPanel =
    approval !== null || challenge.phase === "IN_PROGRESS" || challenge.pendingJudgeCount > 0;

  return (
    <article
      className={cn(
        "rounded-20 relative isolate flex flex-col gap-1 overflow-hidden p-5",
        TONE_CLASS[tone],
        className,
      )}
    >
      <div className="flex flex-col gap-3">
        <div className="flex gap-1">
          {approval && (
            <Badge variant="neutral" className={cn(BADGE_CLASS, "text-fg-info")}>
              승인 대기
            </Badge>
          )}
          <Badge variant="neutral" className={BADGE_CLASS}>
            {challenge.category}
          </Badge>
          {challenge.isPrivate && (
            <Badge variant="neutral" className={BADGE_CLASS}>
              비공개
            </Badge>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <h2 className="text-title-2-5 font-title text-fg-neutral">
              <Link
                href={`/challenges/${challenge.id}`}
                aria-label={`${challenge.title} 상세보기`}
                className="after:rounded-20 focus-visible:after:ring-line-focus flex items-center gap-2 after:absolute after:inset-0 after:z-10 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset"
              >
                <span className="min-w-0 wrap-break-word">{challenge.title}</span>
                <DraftArrowIcon aria-hidden className="text-fg-secondary shrink-0" />
              </Link>
            </h2>
            <p className="text-body-md font-body-normal text-fg-secondary">
              {challenge.description}
            </p>
          </div>
          <p className="text-body-md font-body-normal text-fg-secondary">
            {formatCardPeriod(challenge.startDate, challenge.endDate)}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3">
        {approval ? (
          <ApprovalSteps startDate={challenge.startDate} startHeld={approval.startHeld} />
        ) : (
          <CardProgress currentDay={challenge.currentDay} totalDays={challenge.totalDays} />
        )}

        {showPanel && (
          // 옆 카드가 더 높아도 버튼이 같은 자리에 오도록 남는 높이를 채우고 버튼을 바닥에 붙인다.
          <div
            className={cn(
              "bg-surface-primary rounded-16 flex flex-1 flex-col gap-2.5 px-3 pt-4 pb-3",
              // 오늘 인증한 팀원 칸이 있는 진행 중 카드의 높이
              approval && "min-h-[235.6px]",
            )}
          >
            {showMembers && (
              <TodayMembers
                onOpen={(userId, submittedAt, button) => {
                  trigger.current = button;
                  history.open({ userId, date: todayKst(), submittedAt });
                }}
                members={members}
                certifiedCount={today.certifiedCount}
                targetCount={today.targetCount}
              />
            )}
            {approval ? (
              <ApprovalNotice approval={approval} pointAmount={challenge.depositAmount} />
            ) : (
              <div className="relative z-20 mt-auto flex flex-col gap-2.5">
                {challenge.pendingJudgeCount > 0 && (
                  <Button asChild variant="subtle" fullWidth>
                    <Link href={`/challenges/${challenge.id}/manage/certifications`}>
                      <CheckCircleIcon aria-hidden />
                      판정할 인증 {challenge.pendingJudgeCount}건 · 판정하기
                    </Link>
                  </Button>
                )}
                {challenge.phase === "IN_PROGRESS" && submitted ? (
                  <Button fullWidth disabled>
                    <CameraIcon aria-hidden />
                    인증완료
                  </Button>
                ) : challenge.phase === "IN_PROGRESS" ? (
                  <Button asChild fullWidth>
                    <Link href={`/challenges/${challenge.id}/certifications/new`}>
                      <CameraIcon aria-hidden />
                      지금 인증하기
                    </Link>
                  </Button>
                ) : null}
              </div>
            )}
          </div>
        )}
      </div>
      {history.story && (
        <HomeStory
          challengeId={String(challenge.id)}
          target={history.story}
          onClose={history.close}
          onSent={() => {
            history.finish();
            router.push(`/challenges/${challenge.id}/chat`);
          }}
          epoch={history.epoch}
          trigger={trigger}
        />
      )}
    </article>
  );
}

function HomeStory({
  challengeId,
  target,
  onClose,
  trigger,
  onSent,
  epoch,
}: {
  challengeId: string;
  target: { userId: number; date: string; submittedAt: string };
  onClose: () => void;
  trigger: React.RefObject<HTMLButtonElement | null>;
  onSent: () => void;
  epoch: React.RefObject<number>;
}) {
  const feed = useCertificationFeed(challengeId, target.date, true);
  const room = useChatRoom(Number(challengeId));
  const reply = useStoryReply(
    room,
    (sentEpoch) => {
      if (sentEpoch === epoch.current) onSent();
    },
    epoch,
  );
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const items = (feed.data?.certDate === target.date ? feed.data.items : []).filter(
    (item) =>
      item.imageUrl && (item.mine || item.status === "APPROVED" || item.status === "AUTO_APPROVED"),
  );
  const initial = items.find(
    (item) =>
      item.userId === target.userId &&
      Date.parse(item.submittedAt) === Date.parse(target.submittedAt),
  );
  const active = items.find(
    (item) => item.certificationId === (selectedId ?? initial?.certificationId),
  );
  return (
    <CertificationStory
      items={items}
      selectedId={selectedId ?? initial?.certificationId ?? -1}
      onSelect={setSelectedId}
      onClose={onClose}
      locked={reply.sentId !== null}
      footer={
        active && (active.status === "APPROVED" || active.status === "AUTO_APPROVED") ? (
          <StoryReplyForm
            room={room}
            reply={reply}
            certificationId={active.certificationId}
            allowSending
          />
        ) : null
      }
      loading={feed.isPending}
      failed={feed.isError}
      onRetryImage={() => void feed.refetch()}
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        trigger.current?.focus();
      }}
    />
  );
}
