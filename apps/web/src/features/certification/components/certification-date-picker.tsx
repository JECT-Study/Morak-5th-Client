import { useRef, useState, type ReactNode } from "react";

import { fromDateString, toDateString } from "@/shared/lib/date";
import BottomSheet from "@/shared/ui/bottom-sheet";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { ArrowDownIcon, CloseIcon } from "@/shared/ui/icons";

type CertificationDatePickerProps = {
  date: string;
  minDate: string;
  maxDate: string;
  today: string;
  onChange: (date: string) => void;
  children: ReactNode;
};

/** 인증 탭 날짜 선택(Figma 7445:29295). 선택완료 전에는 피드 날짜를 그대로 둔다. */
export default function CertificationDatePicker({
  date,
  minDate,
  maxDate,
  today,
  onChange,
  children,
}: CertificationDatePickerProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  // 닫으면 임시 선택을 버리고, 다시 열 때 현재 피드 날짜로 시작한다.
  const [draft, setDraft] = useState<string | null>(null);
  const start = fromDateString(minDate);
  const end = fromDateString(maxDate);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={draft !== null}
        onClick={() => setDraft(date)}
        className="border-line rounded-8 text-label-md font-label-normal text-fg-primary focus-visible:ring-line-focus flex h-9 flex-1 items-center justify-center gap-3 border focus-visible:ring-2 focus-visible:outline-none"
      >
        <span className="sr-only">날짜 선택</span>
        {children}
        <ArrowDownIcon aria-hidden className="text-icon-sub !size-4" />
      </button>
      <BottomSheet
        open={draft !== null}
        onOpenChange={(open) => {
          if (!open) setDraft(null);
        }}
        title="날짜 선택"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          trigger.current?.focus();
        }}
        action={
          <button type="button" aria-label="닫기" onClick={() => setDraft(null)}>
            <CloseIcon aria-hidden className="size-7" />
          </button>
        }
        footer={
          <Button
            fullWidth
            onClick={() => {
              if (draft) onChange(draft);
              setDraft(null);
            }}
          >
            선택완료
          </Button>
        }
      >
        {draft && (
          <Calendar
            className="[&_nav_button[aria-disabled=true]]:text-fg-disabled self-center"
            mode="single"
            required
            selected={fromDateString(draft)}
            today={fromDateString(today)}
            defaultMonth={fromDateString(date)}
            startMonth={start}
            endMonth={end}
            disabled={[{ before: start }, { after: end }]}
            onSelect={(day) => setDraft(toDateString(day))}
          />
        )}
      </BottomSheet>
    </>
  );
}
