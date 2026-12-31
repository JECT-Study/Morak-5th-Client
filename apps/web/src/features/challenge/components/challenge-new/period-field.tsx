"use client";

import { useId, useRef, useState } from "react";
import { useController, type Control } from "react-hook-form";

import { addDays, fromDateString, toDateString, todayKst } from "@/shared/lib/date";
import { cn } from "@/shared/lib/utils";
import BottomSheet from "@/shared/ui/bottom-sheet";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { CalendarIcon, CloseIcon } from "@/shared/ui/icons";

import { type ChallengeCreateForm, MIN_PERIOD_DAYS, minEndDate } from "../../create-schema";

type Target = "startDate" | "endDate";

/** "2025-03-04" → "25.03.04" (Figma "Schedule/Date field") */
const toFieldText = (date: string) => date.slice(2).replaceAll("-", ".");

/**
 * 진행 기간(Figma "Challenge Dates"): 시작일 ~ 종료일 두 칸.
 * 칸을 누르면 "날짜 선택" 시트가 열리고, 날짜를 고른 뒤 "YYYY.MM.DD. 선택"을 눌러야 반영된다.
 * - 시작일은 KST 기준 내일부터(백엔드 INVALID_START_DATE).
 * - 종료일은 시작일 + 6일부터(최소 7일). 시작일을 바꿔 종료일이 너무 이르면 종료일을 비운다.
 */
export default function PeriodField({ control }: { control: Control<ChallengeCreateForm> }) {
  const id = useId();
  const start = useController({ control, name: "startDate" });
  const end = useController({ control, name: "endDate" });
  const [target, setTarget] = useState<Target | null>(null);
  const [draft, setDraft] = useState("");
  const startRef = useRef<HTMLButtonElement | null>(null);
  const endRef = useRef<HTMLButtonElement | null>(null);
  // 시트를 닫을 때 포커스를 돌려줄 칸. 닫는 순간 target이 null이 되므로 따로 기억한다.
  const lastTarget = useRef<Target>("startDate");

  const openSheet = (next: Target) => {
    lastTarget.current = next;
    setDraft(next === "startDate" ? start.field.value : end.field.value);
    setTarget(next);
  };

  const apply = () => {
    if (target === "startDate") {
      start.field.onChange(draft);
      if (end.field.value && end.field.value < minEndDate(draft)) end.field.onChange("");
    } else if (target === "endDate") {
      end.field.onChange(draft);
    }
    setTarget(null);
  };

  const error = start.fieldState.error?.message ?? end.fieldState.error?.message;

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="flex flex-col gap-2">
      <span
        id={`${id}-label`}
        className="text-label-lg font-title text-fg-neutral flex gap-0.5 px-0.5"
      >
        진행 기간
        <span aria-hidden className="text-danger">
          *
        </span>
        <span className="sr-only">(필수)</span>
      </span>
      <div className="flex items-center gap-2">
        <DateButton
          ref={(node) => {
            startRef.current = node;
            start.field.ref(node);
          }}
          label="시작일"
          value={start.field.value}
          invalid={!!start.fieldState.error}
          errorId={error ? `${id}-error` : undefined}
          onClick={() => openSheet("startDate")}
        />
        <span aria-hidden className="text-body-md font-body-normal text-fg-tertiary">
          ~
        </span>
        <DateButton
          ref={(node) => {
            endRef.current = node;
            end.field.ref(node);
          }}
          label="종료일"
          value={end.field.value}
          invalid={!!end.fieldState.error}
          errorId={error ? `${id}-error` : undefined}
          onClick={() => openSheet("endDate")}
        />
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-body-sm text-danger px-0.5">
          {error}
        </p>
      )}

      <BottomSheet
        open={target !== null}
        onOpenChange={(open) => {
          if (!open) setTarget(null);
        }}
        title="날짜 선택"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          (lastTarget.current === "startDate" ? startRef : endRef).current?.focus();
        }}
        action={
          <button type="button" aria-label="닫기" onClick={() => setTarget(null)}>
            <CloseIcon aria-hidden className="size-7" />
          </button>
        }
        footer={
          <Button fullWidth disabled={!draft} onClick={apply}>
            {draft ? `${draft.replaceAll("-", ".")}. 선택` : "선택"}
          </Button>
        }
      >
        {target && (
          <PeriodCalendar
            value={draft}
            today={todayKst()}
            minDate={
              target === "startDate"
                ? addDays(todayKst(), 1)
                : start.field.value
                  ? minEndDate(start.field.value)
                  : // 시작일 전이면 가장 빠른 시작일(내일) 기준. 내일 + (7 - 1)일 = 오늘 + 7일
                    addDays(todayKst(), MIN_PERIOD_DAYS)
            }
            onSelect={setDraft}
          />
        )}
      </BottomSheet>
    </div>
  );
}

function DateButton({
  label,
  value,
  invalid,
  errorId,
  onClick,
  ref,
}: {
  label: string;
  value: string;
  invalid: boolean;
  /** 에러 문구 id. 칸에 포커스가 가면 왜 틀렸는지 함께 읽는다. */
  errorId?: string;
  onClick: () => void;
  ref: (node: HTMLButtonElement | null) => void;
}) {
  return (
    <button
      ref={ref}
      aria-describedby={errorId}
      type="button"
      aria-haspopup="dialog"
      aria-label={value ? `${label} ${value.replaceAll("-", ".")}` : `${label} 선택`}
      onClick={onClick}
      className={cn(
        "border-line bg-surface-primary rounded-12 focus-visible:border-line-focus flex h-13 min-w-0 flex-1 items-center justify-between border pr-3 pl-4 outline-none",
        invalid && "border-danger focus-visible:border-danger",
      )}
    >
      <span
        className={cn(
          "text-body-lg font-body-normal whitespace-nowrap",
          value ? "text-fg-neutral" : "text-fg-disabled",
        )}
      >
        {value ? toFieldText(value) : label}
      </span>
      <CalendarIcon aria-hidden className="text-icon-sub shrink-0" />
    </button>
  );
}

/**
 * 시트가 열릴 때만 그려지므로 오늘 날짜는 부모가 시트 안에서 계산해 넘긴다.
 * cacheComponents에서는 렌더링 중 new Date()가 미리 렌더링 값으로 굳을 수 있어 화면 밖에서 계산하지 않는다.
 */
function PeriodCalendar({
  value,
  today,
  minDate,
  onSelect,
}: {
  value: string;
  /** KST 오늘("YYYY-MM-DD"). 달력 기본값은 기기 시간대라 KST와 날짜가 다를 수 있어 직접 넘긴다. */
  today: string;
  minDate: string;
  onSelect: (value: string) => void;
}) {
  const selected = value ? fromDateString(value) : undefined;
  return (
    <Calendar
      className="self-center pt-2 pb-4"
      mode="single"
      required
      selected={selected}
      today={fromDateString(today)}
      defaultMonth={selected ?? fromDateString(minDate)}
      disabled={(date: Date) => toDateString(date) < minDate}
      onSelect={(date) => onSelect(toDateString(date))}
    />
  );
}
