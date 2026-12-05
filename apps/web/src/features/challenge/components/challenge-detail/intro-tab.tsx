import { CalendarDays, Camera, Clock3, Coins, Info, Users } from "lucide-react";
import type { ReactNode } from "react";

import { formatPeriodWithDuration } from "../../utils";

export type ChallengeIntroData = {
  description: string | null;
  startDate: string;
  endDate: string;
  certificationTime: string;
  commonMission: string;
  capacity: number;
  memberCount: number;
  pointAmount: number;
  rules: string[];
};

const REFUND_RULES = [
  "인증률 80% 이상 · 보증금 전액 환급",
  "인증률 60% 이상 · 보증금 50% 환급",
  "인증률 60% 미만 · 환급 불가",
];
const NOTICES = [
  "인증 사진에는 기상 직후 시간이 보여야 해요",
  "허위 및 중복 사진은 반려 될 수 있어요",
  "방장 및 부방장이 승인한 인증만 인증률에 반영돼요",
  "시작 이후 중도 포기 시 보증금은 환급되지 않아요",
];

export default function IntroTab({
  description,
  startDate,
  endDate,
  certificationTime,
  commonMission,
  capacity,
  memberCount,
  pointAmount,
  rules,
}: ChallengeIntroData) {
  return (
    <div className="bg-surface-secondary flex flex-col gap-3">
      {description && (
        <Section title="챌린지 소개">
          <p className="text-body-md text-fg-secondary break-keep whitespace-pre-line">
            {description}
          </p>
        </Section>
      )}
      <Section title="기본 정보">
        <dl className="flex flex-col gap-3">
          <InfoRow icon={<CalendarDays />} title="기간">
            {formatPeriodWithDuration(startDate, endDate)}
          </InfoRow>
          <InfoRow icon={<Clock3 />} title="시간">
            {certificationTime}
          </InfoRow>
          <InfoRow icon={<Camera />} title="인증">
            {commonMission}
          </InfoRow>
          <InfoRow icon={<Users />} title="인원수">
            {memberCount}/{capacity}명
          </InfoRow>
          {pointAmount > 0 && (
            <InfoRow icon={<Coins />} title="포인트">
              {pointAmount.toLocaleString("ko-KR")}P
            </InfoRow>
          )}
        </dl>
      </Section>
      {rules.length > 0 && (
        <Section title="방장이 정한 인증 규칙">
          <BulletList items={rules} />
        </Section>
      )}
      <Section title="인증 및 환급 규칙">
        <BulletList items={REFUND_RULES} />
      </Section>
      <Section title="참여 시 유의사항">
        <BulletList items={NOTICES} />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bg-surface-primary flex flex-col gap-3 px-4 py-5">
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
    <div className="text-body-md flex items-start gap-1">
      <span aria-hidden className="text-icon-sub mt-0.5 [&_svg]:size-4">
        {icon}
      </span>
      <dt className="text-fg-secondary w-[74px] shrink-0">{title}</dt>
      <dd className="text-fg-neutral min-w-0">{children}</dd>
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item} className="text-body-md text-fg-secondary flex items-start gap-1 py-2">
          <Info aria-hidden className="text-icon-sub mt-0.5 size-4 shrink-0" />
          {item}
        </li>
      ))}
    </ul>
  );
}
