"use client";

import { Switch as SwitchPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

/**
 * 켜기·끄기 스위치. radix Switch라 role="switch"로 읽히고 Space로 토글된다.
 * 38×24. 동그라미는 꺼지면 16(왼쪽 4), 켜지면 20(오른쪽 2)이다(Figma "Switch/").
 * 꺼짐 면은 Figma Surface-neutral-strong을 사용한다.
 */
export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "rounded-max bg-surface-strong inline-flex h-6 w-[38px] shrink-0 items-center transition-colors",
        "data-[state=checked]:bg-surface-brand",
        "focus-visible:ring-line-focus focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="rounded-max bg-surface-primary block size-4 translate-x-1 shadow-sm transition-[translate,width,height] data-[state=checked]:size-5 data-[state=checked]:translate-x-4" />
    </SwitchPrimitive.Root>
  );
}
