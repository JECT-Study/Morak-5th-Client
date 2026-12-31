import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";
import {
  CalendarIcon,
  CameraIcon,
  ClockIcon,
  InfoIcon,
  PointIcon,
  UsersIcon,
} from "@/shared/ui/icons";

import { formatPeriodWithDuration } from "../../utils";

export type ChallengeIntroData = {
  /** 챌린지 소개. 없으면 소개 섹션을 생략한다. */
  description: string | null;
  /** 챌린지 기간("YYYY-MM-DD"). */
  startDate: string;
  endDate: string;
  /** 매일 인증 마감 시각. */
  certificationTime: string;
  /** 방장이 입력한 공동 미션. */
  commonMission: string;
  capacity: number;
  memberCount: number;
  /** 1인당 참여 포인트. 0이면 표시하지 않는다. */
  pointAmount: number;
};

const REFUND_RULES = [
  "팀 달성률 95% 이상 · 전액 반환 + 추가 장작",
  "팀 달성률 90% 이상 · 전액 반환",
  "팀 달성률 90% 미만 · 달성률만큼 반환",
  "실패 누적 퇴장 · 반환 없음",
];
const NOTICES = [
  "인증 사진에는 기상 직후 시간이 보여야 해요",
  "허위 및 중복 사진은 반려 될 수 있어요",
  "방장 및 부방장이 승인한 인증만 인증률에 반영돼요",
  "시작 이후 중도 포기 시 보증금은 환급되지 않아요",
];

/** 챌린지 상세 소개 탭. 소개와 기본 정보, 시안의 규칙과 유의사항을 보여준다. */
export default function IntroTab({
  description,
  startDate,
  endDate,
  certificationTime,
  commonMission,
  capacity,
  memberCount,
  pointAmount,
}: ChallengeIntroData) {
  return (
    <div className="bg-surface-secondary flex flex-col">
      {description && (
        <Section
          title="챌린지 소개"
          className="after:bg-surface-secondary relative after:absolute after:inset-x-4 after:bottom-0 after:h-0.5"
        >
          <p className="text-body-lg font-body-normal text-fg-secondary break-keep whitespace-pre-line">
            {description}
          </p>
        </Section>
      )}
      <Section title="기본 정보" className="px-[19px]">
        <dl className="flex flex-col gap-3.5">
          <InfoRow icon={<CalendarIcon className="-m-px !size-[18px]" />} title="기간">
            {formatPeriodWithDuration(startDate, endDate)}
          </InfoRow>
          <InfoRow icon={<ClockIcon />} title="시간">
            {certificationTime}
          </InfoRow>
          <InfoRow icon={<CameraIcon />} title="인증">
            {commonMission}
          </InfoRow>
          <InfoRow icon={<UsersIcon />} title="인원수">
            {memberCount}/{capacity}명
          </InfoRow>
          {pointAmount > 0 && (
            <InfoRow icon={<PointIcon />} title="포인트">
              {pointAmount.toLocaleString("ko-KR")}P
            </InfoRow>
          )}
        </dl>
      </Section>
      <Section title="인증 및 환급 규칙" className="mt-3">
        <BulletList items={REFUND_RULES} />
      </Section>
      <Section title="참여 시 유의사항" className="mt-3">
        <BulletList items={NOTICES} />
      </Section>
    </div>
  );
}

function Section({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("bg-surface-primary flex flex-col gap-3 px-4 py-5", className)}>
      <h3 className="text-title-1 font-title text-fg-neutral">{title}</h3>
      {children}
    </section>
  );
}

function InfoRow({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="text-body-lg font-body-strong flex items-start gap-1">
      <span aria-hidden className="text-icon-sub mt-0.5 [&_svg]:size-4">
        {icon}
      </span>
      <dt className="text-fg-secondary w-[54px] shrink-0">{title}</dt>
      <dd className="text-fg-neutral min-w-0">{children}</dd>
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item} className="text-body-md text-fg-secondary flex items-start gap-1 py-2">
          <InfoIcon aria-hidden className="text-icon-sub mt-0.5 size-4 shrink-0" />
          {item}
        </li>
      ))}
    </ul>
  );
}
