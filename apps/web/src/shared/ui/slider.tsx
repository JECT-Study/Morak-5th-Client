"use client";

import { Slider as SliderPrimitive } from "radix-ui";

const POINTS = [0, 1000, 2000, 3000, 4000, 5000] as const;

type SliderProps = {
  /** 스크린리더에서 슬라이더의 용도를 구별하는 이름. */
  label: string;
  value: number;
  onValueChange: (value: number) => void;
  disabled?: boolean;
};

/** 0~5,000P를 1,000P 단위로 선택한다. */
export function Slider({ label, value, onValueChange, disabled = false }: SliderProps) {
  return (
    <div className="flex w-full flex-col gap-2">
      <SliderPrimitive.Root
        value={[value]}
        onValueChange={([next]) => onValueChange(next)}
        min={0}
        max={5000}
        step={1000}
        disabled={disabled}
        className="relative flex h-6 w-full touch-none items-center select-none data-[disabled]:opacity-50"
      >
        <SliderPrimitive.Track className="bg-surface-secondary-pressed relative h-2 w-full grow overflow-hidden rounded-full">
          <SliderPrimitive.Range className="bg-surface-brand absolute h-full" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          aria-label={label}
          aria-valuetext={`${value.toLocaleString("ko-KR")}포인트`}
          className="bg-surface-primary border-line-tertiary shadow-raised focus-visible:ring-line-focus block size-6 rounded-full border focus-visible:ring-2 focus-visible:outline-none"
        />
      </SliderPrimitive.Root>
      <div
        aria-hidden
        className="text-caption font-label-normal text-fg-tertiary flex justify-between"
      >
        {POINTS.map((point) => (
          <span key={point} className={point === value ? "text-fg-brand font-title" : undefined}>
            {point.toLocaleString("ko-KR")}
            {point === 0 || point === 5000 ? "P" : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
