"use client";

import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { useId, type ComponentProps, type ReactNode } from "react";

import { cn } from "@/shared/lib/utils";
import { CheckIcon, MinusIcon } from "@/shared/ui/icons";

type CheckboxProps = ComponentProps<typeof CheckboxPrimitive.Root> & {
  /** 넘기면 체크박스 옆에 라벨을 그리고, 라벨을 눌러도 체크된다. */
  label?: ReactNode;
  /** 선택 상태의 색상. 기본은 브랜드 색이다. */
  tone?: "brand" | "neutral";
};

/**
 * 체크박스(Figma "Checkbox"). 상자 20px, 모서리 4, 선택 전 테두리 Line/Neutral/Primary, 선택 후 브랜드 색.
 * radix Checkbox라 Space로 토글되고, checked="indeterminate"(일부 선택)도 스크린리더에 "혼합"으로 읽힌다.
 * 상자는 작지만 label과 함께 쓰면 줄 전체가 눌리는 영역이 된다.
 */
export function Checkbox({ className, label, id, tone = "brand", ...props }: CheckboxProps) {
  const autoId = useId();
  const checkboxId = id ?? autoId;

  const box = (
    <CheckboxPrimitive.Root
      id={checkboxId}
      data-slot="checkbox"
      className={cn(
        "peer border-line bg-surface-primary text-fg-inverse rounded-4 flex size-5 shrink-0 items-center justify-center border transition-colors",
        "active:bg-surface-secondary",
        tone === "brand"
          ? "data-[state=checked]:border-surface-brand data-[state=checked]:bg-surface-brand data-[state=indeterminate]:border-surface-brand data-[state=indeterminate]:bg-surface-brand data-[state=checked]:active:border-surface-brand-pressed data-[state=checked]:active:bg-surface-brand-pressed data-[state=indeterminate]:active:border-surface-brand-pressed data-[state=indeterminate]:active:bg-surface-brand-pressed"
          : "data-[state=checked]:border-surface-inverse data-[state=checked]:bg-surface-inverse data-[state=indeterminate]:border-surface-inverse data-[state=indeterminate]:bg-surface-inverse data-[state=checked]:active:border-surface-inverse-pressed data-[state=checked]:active:bg-surface-inverse-pressed data-[state=indeterminate]:active:border-surface-inverse-pressed data-[state=indeterminate]:active:bg-surface-inverse-pressed",
        "focus-visible:ring-line-focus focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
        "disabled:border-line-disabled disabled:bg-surface-disabled disabled:text-icon-disabled disabled:cursor-not-allowed",
        "disabled:data-[state=checked]:border-line-disabled disabled:data-[state=checked]:bg-surface-disabled disabled:data-[state=indeterminate]:border-line-disabled disabled:data-[state=indeterminate]:bg-surface-disabled",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center">
        {props.checked === "indeterminate" ? (
          <MinusIcon aria-hidden className="size-4" strokeWidth={1.6} />
        ) : (
          <CheckIcon aria-hidden className="size-4" strokeWidth={1.6} />
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );

  if (!label) return box;
  return (
    <div className="flex min-h-6 items-center gap-2">
      {box}
      <label
        htmlFor={checkboxId}
        className="text-label-md font-label-normal text-fg-neutral min-w-0 flex-1 cursor-pointer"
      >
        {label}
      </label>
    </div>
  );
}
