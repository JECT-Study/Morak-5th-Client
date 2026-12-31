"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { cn } from "@/shared/lib/utils";
import BottomSheet from "@/shared/ui/bottom-sheet";
import { Button } from "@/shared/ui/button";
import { ArrowDownIcon, CloseIcon } from "@/shared/ui/icons";

import { fetchMyParticipations } from "../challenge-api";
import type { ChallengeStatus, MyParticipationItem, ParticipationRole } from "../types";

const STATUS_LABEL: Partial<Record<ChallengeStatus, string>> = {
  RECRUITING: "모집 중",
  START_HELD: "시작 보류",
  IN_PROGRESS: "진행 중",
  FINALIZING: "결과 집계 중",
  ENDED: "종료",
};

/** "2026-12-15" → "2026.12.15" */
const dotted = (date: string) => date.replaceAll("-", ".");

type Summary = { title: string; status: ChallengeStatus; startDate: string; endDate: string };

type Props = {
  challengeId: string;
  /** 지금 보고 있는 챌린지(상세 응답). 아직 없으면 자리만 잡는다. */
  current: Summary | undefined;
  /** 상태 뒤에 붙는 현재 화면 정보. 예) "신청 대기 3명" */
  detail?: string;
  /** 선택 시트에서 다른 챌린지의 상태 뒤에 붙는 정보. 목록 응답에 값이 있을 때만 준다. */
  detailFor?: (item: MyParticipationItem) => string | undefined;
  /** 고를 수 있는 챌린지: 내 역할 */
  roles: readonly ParticipationRole[];
  /** 고를 수 있는 챌린지: 챌린지 상태 */
  statuses: readonly ChallengeStatus[];
  /** 다른 챌린지를 고르면 갈 주소 */
  hrefFor: (challengeId: number) => string;
  /** 지금 챌린지를 불러오지 못했을 때 다시 부른다. 있으면 빈 카드 대신 안내와 재시도 버튼을 보인다. */
  onRetry?: () => void;
};

const subtitle = (status: ChallengeStatus, detail?: string) =>
  [STATUS_LABEL[status], detail].filter(Boolean).join(" · ");

/**
 * 방장 관리 화면 위 챌린지 카드와 챌린지 선택 시트(Figma `7342:30182`, `7355:31043`).
 * 관리할 수 있는 챌린지가 둘 이상이면 카드를 눌러 다른 챌린지로 바꾼다(주소를 바꿔 같은 화면을 다시 연다).
 * 고를 목록은 내 챌린지 목록(HOME)에서 역할·상태로 거른다. 다른 챌린지의 대기 수는 따로 부르지 않고
 * 목록 응답에 있을 때만(detailFor) 보인다.
 */
export function ManageChallengePicker({
  challengeId,
  current,
  detail,
  detailFor,
  roles,
  statuses,
  hrefFor,
  onRetry,
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const candidates = useQuery({
    queryKey: ["users", "me", "participations"],
    queryFn: () => fetchMyParticipations(),
    select: (page): MyParticipationItem[] =>
      page.items.filter(
        (item) => roles.includes(item.myRole) && statuses.includes(item.challengeStatus),
      ),
  });
  const options = candidates.data ?? [];
  const canSwitch = options.some((item) => String(item.challengeId) !== challengeId);

  const card = current ? (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-1 text-left">
        <span className="text-title-0 font-title text-fg-primary break-keep">{current.title}</span>
        <span className="text-label-md font-label-normal text-fg-secondary">
          {subtitle(current.status, detail)}
        </span>
        <span className="text-body-sm font-body-normal text-fg-secondary">
          {dotted(current.startDate)}~{dotted(current.endDate)}
        </span>
      </span>
      {canSwitch && <ArrowDownIcon aria-hidden className="text-icon-sub shrink-0" />}
    </>
  ) : null;

  if (!current && onRetry) {
    return (
      <div className="bg-background-secondary px-4 py-5">
        <div
          role="alert"
          className="bg-surface-primary rounded-16 shadow-flat flex min-h-[94px] w-full items-center gap-2.5 px-4 py-2"
        >
          <span className="text-body-sm font-body-normal text-fg-secondary flex-1">
            챌린지 정보를 불러오지 못했어요.
          </span>
          <Button variant="neutral" size="sm" onClick={onRetry}>
            다시 시도
          </Button>
        </div>
      </div>
    );
  }

  const cardClass =
    "bg-surface-primary rounded-16 shadow-flat flex min-h-[94px] w-full items-center gap-2.5 px-4 py-2";

  return (
    <div className="bg-background-secondary px-4 py-5">
      {canSwitch ? (
        <button
          type="button"
          aria-label={current ? `${current.title}, 다른 챌린지 선택` : "챌린지 선택"}
          className={cn(
            cardClass,
            "focus-visible:ring-line-focus focus-visible:ring-2 focus-visible:outline-none",
          )}
          onClick={() => {
            setSelected(Number(challengeId));
            setOpen(true);
          }}
        >
          {card}
        </button>
      ) : (
        <div className={cardClass}>{card}</div>
      )}

      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        title="챌린지 선택"
        action={
          <button type="button" aria-label="닫기" onClick={() => setOpen(false)}>
            <CloseIcon aria-hidden className="size-7" />
          </button>
        }
        footer={
          <Button
            fullWidth
            onClick={() => {
              setOpen(false);
              if (selected !== null && String(selected) !== challengeId) {
                router.replace(hrefFor(selected));
              }
            }}
          >
            선택완료
          </Button>
        }
      >
        <div role="radiogroup" aria-label="관리할 챌린지" className="flex flex-col gap-3">
          {options.map((item) => {
            const checked = selected === item.challengeId;
            return (
              <button
                key={item.challengeId}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => setSelected(item.challengeId)}
                className={cn(
                  "rounded-12 focus-visible:ring-line-focus flex w-full items-center gap-3 border p-4 text-left focus-visible:ring-2 focus-visible:outline-none",
                  checked
                    ? "border-line-brand bg-surface-selected"
                    : "border-line bg-surface-primary",
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-title-0 font-title text-fg-primary break-keep">
                    {item.title}
                  </span>
                  <span className="text-label-sm font-label-normal text-fg-secondary">
                    {subtitle(
                      item.challengeStatus,
                      String(item.challengeId) === challengeId ? detail : detailFor?.(item),
                    )}
                  </span>
                  <span className="text-body-xs font-body-normal text-fg-secondary">
                    {dotted(item.startDate)}~{dotted(item.endDate)}
                  </span>
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full",
                    checked ? "bg-surface-brand" : "border-line border",
                  )}
                >
                  {checked && <span className="bg-surface-primary size-2 rounded-full" />}
                </span>
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </div>
  );
}
