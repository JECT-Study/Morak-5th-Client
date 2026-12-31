"use client";

import type { ComponentProps } from "react";
import { DayPicker } from "react-day-picker";
import { ko } from "react-day-picker/locale";

import { cn } from "@/shared/lib/utils";
import { ArrowLeftIcon, ArrowRightIcon } from "@/shared/ui/icons";

const navButtonClassName =
  "text-fg-neutral hover:bg-surface-secondary focus-visible:ring-line-focus flex size-10 -mt-1 items-center justify-center rounded-max focus-visible:ring-2 focus-visible:outline-none aria-disabled:text-fg-disabled";

/**
 * 달력(react-day-picker). JDS DatePicker 자리를 잇는다.
 * 날짜는 버튼이고 방향키로 옮겨 다니며, 고를 수 없는 날은 aria-disabled로 알린다. 요일·월 이름은 한국어.
 * 렌더링 중에 오늘 날짜(new Date())를 읽으므로, 시트가 열릴 때처럼 사용자가 연 뒤에만 그린다.
 * (cacheComponents에서 페이지와 같이 미리 렌더링되면 에러가 난다)
 * 모양은 Figma "Calendar/Month"(336×336): 이번 달 날짜만, 월 이동 화살표는 제목 바로 옆, 오늘은 회색 원, 선택일은 브랜드 원(36).
 * 주 수가 다른 달로 넘겨도 화살표가 움직이지 않게 표 높이는 6주로 둔다.
 */
export function Calendar({ className, classNames, ...props }: ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      locale={ko}
      navLayout="around"
      className={cn("w-full max-w-[336px]", className)}
      classNames={{
        month: "grid grid-cols-[1fr_auto_1fr] items-start gap-x-4",
        // 누르는 영역은 40, 화살표 그림은 24라 위아래로 8씩 넘친다.
        button_previous: cn(navButtonClassName, "justify-self-end"),
        button_next: navButtonClassName,
        month_caption: "h-12 pt-1",
        caption_label: "text-title-0 font-title text-fg-neutral",
        month_grid: "col-span-3 block min-h-72 w-full [&_thead]:block",
        weekdays: "flex",
        weekday:
          "text-caption font-body-normal text-fg-quaternary flex h-4 flex-1 items-center justify-center",
        weeks: "mt-2 block",
        week: "flex",
        day: "flex h-11 flex-1 items-center justify-center",
        day_button: cn(
          "text-body-md font-body-strong text-fg-neutral flex size-9 items-center justify-center rounded-max transition-colors",
          "hover:bg-surface-secondary focus-visible:ring-line-focus focus-visible:ring-2 focus-visible:outline-none",
        ),
        selected:
          "[&>button]:bg-surface-brand [&>button]:text-fg-inverse [&>button]:font-title [&>button]:hover:bg-surface-brand-hover",
        today: "not-aria-selected:[&>button]:bg-surface-tertiary",
        disabled: "[&>button]:text-fg-disabled [&>button]:pointer-events-none",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? <ArrowLeftIcon aria-hidden /> : <ArrowRightIcon aria-hidden />,
      }}
      {...props}
    />
  );
}
