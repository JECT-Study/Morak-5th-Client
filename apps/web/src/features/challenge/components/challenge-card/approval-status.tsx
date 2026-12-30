import Link from "next/link";

import { useClockValue } from "@/shared/lib/use-clock-value";
import { todayKst } from "@/shared/lib/date";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { DraftClockIcon, DraftPointIcon } from "@/shared/ui/icons";

import { toRecruitingQuery } from "../../recruiting-query";
import type { ApprovalInfo } from "../../types";
import { formatApprovalStart, formatMonthDay } from "../../utils";

type ApprovalStepsProps = { startDate: string; startHeld: boolean };

/** 승인 대기 3단계(Figma `7653:34144`). 진행 중 카드의 진행 바(CardProgress)와 높이(49px)가 같다. */
export function ApprovalSteps({ startDate, startHeld }: ApprovalStepsProps) {
  const today = useClockValue(todayKst);
  const steps = [
    { label: "신청 완료", bar: "bg-surface-brand" },
    { label: "방장 확인 중", bar: "bg-surface-info", current: true },
    { label: formatApprovalStart(startDate, startHeld, today), bar: "bg-surface-secondary" },
  ];
  return (
    <ol aria-label="신청 진행 단계" className="grid h-[48.6px] grid-cols-3 items-end gap-1">
      {steps.map(({ label, bar, current }) => (
        <li
          key={bar}
          aria-current={current && "step"}
          className="flex flex-col gap-1 whitespace-nowrap"
        >
          <span
            className={cn(
              "text-body-xs",
              current ? "font-title text-fg-neutral" : "font-body-normal text-fg-secondary",
            )}
          >
            {label}
          </span>
          <span aria-hidden className={cn("h-2 rounded-full", bar)} />
        </li>
      ))}
    </ol>
  );
}

type ApprovalNoticeProps = { approval: ApprovalInfo; pointAmount: number };

/** 언제까지 답이 오는지, 건 포인트가 안전한지와 [비슷한 챌린지 보기] */
export function ApprovalNotice({ approval, pointAmount }: ApprovalNoticeProps) {
  return (
    <>
      <ul className="flex flex-col gap-3">
        {approval.replyDeadline && (
          <li className="flex gap-2.5">
            <DraftClockIcon aria-hidden className="text-fg-info mt-1 shrink-0" />
            <NoticeText
              title={`${formatMonthDay(approval.replyDeadline)}까지 알려드려요`}
              description="방장 답이 없으면 자동 취소돼요"
            />
          </li>
        )}
        {pointAmount > 0 && (
          <li className="flex gap-2.5">
            <DraftPointIcon aria-hidden className="text-fg-secondary mt-1 size-[15px] shrink-0" />
            <NoticeText
              title={`${pointAmount.toLocaleString("ko-KR")}P 보관 중`}
              description="참여 못 하면 모두 돌려드려요"
            />
          </li>
        )}
      </ul>
      <div className="relative z-20 mt-auto">
        <Button asChild variant="subtle" fullWidth>
          <Link
            href={`/challenges?${toRecruitingQuery({ category: approval.category }, "deadline")}`}
          >
            비슷한 챌린지 보기
          </Link>
        </Button>
      </div>
    </>
  );
}

function NoticeText({ title, description }: { title: string; description: string }) {
  return (
    <div className="min-w-0 break-keep">
      <p className="text-title-0 font-title text-fg-neutral">{title}</p>
      <p className="text-body-md font-body-normal text-fg-secondary">{description}</p>
    </div>
  );
}
