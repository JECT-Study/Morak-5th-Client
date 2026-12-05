import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

/**
 * 필터·카테고리 선택용 칩(Figma "Chip"). 예) 진행 중, 운동, 독서.
 * 켜고 끄는 버튼이라 선택 상태를 aria-pressed로 알린다.
 * 여러 개 중 하나만 고르는 경우에는 SegmentedControl(radio)을 쓴다.
 * 크기 lg 34 / md 32 / sm 24, 좌우 여백 12 / 12 / 8.
 */
const chipVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-1 border border-transparent whitespace-nowrap",
    "transition-[color,background-color,border-color,scale] duration-150 motion-safe:active:scale-96",
    "font-label-normal",
    "hover:bg-surface-secondary-hover hover:text-fg-secondary-hover",
    "active:bg-surface-secondary-pressed active:text-fg-secondary-pressed",
    "disabled:bg-surface-disabled disabled:text-fg-disabled disabled:pointer-events-none",
    "focus-visible:ring-line-focus focus-visible:ring-2 focus-visible:outline-none",
  ],
  {
    variants: {
      variant: {
        outlinedBrand:
          "bg-surface-primary border-line-subtle text-fg-secondary aria-pressed:border-line-brand aria-pressed:bg-surface-brand-subtle aria-pressed:text-fg-brand-strong aria-pressed:font-label-strong",
        solidBrand:
          "bg-surface-secondary text-fg-secondary aria-pressed:bg-surface-brand aria-pressed:text-fg-inverse aria-pressed:font-label-strong",
        outlinedSolidBrand:
          "bg-surface-primary border-line-subtle text-fg-secondary aria-pressed:border-transparent aria-pressed:bg-surface-brand aria-pressed:text-fg-inverse aria-pressed:font-label-strong",
        solidNeutral:
          "bg-surface-secondary text-fg-secondary aria-pressed:bg-surface-inverse aria-pressed:text-fg-inverse aria-pressed:font-label-strong",
        outlinedNeutral:
          "bg-surface-primary border-line-tertiary text-fg-neutral aria-pressed:border-line-focus aria-pressed:text-fg-primary aria-pressed:font-label-strong",
      },
      size: {
        lg: "text-label-md font-title aria-pressed:font-title h-[34px] rounded-full px-3",
        md: "text-label-md h-8 rounded-16 px-3",
        sm: "text-label-sm h-6 rounded-12 px-2",
      },
    },
    defaultVariants: { size: "md", variant: "outlinedBrand" },
  },
);

type ChipProps = Omit<ComponentProps<"button">, "aria-pressed"> &
  VariantProps<typeof chipVariants> & {
    /** 고른 칩이면 true */
    selected?: boolean;
  };

export function Chip({ className, size, variant, selected = false, type, ...props }: ChipProps) {
  return (
    <button
      data-slot="chip"
      type={type ?? "button"}
      aria-pressed={selected}
      className={cn(chipVariants({ size, variant }), className)}
      {...props}
    />
  );
}
