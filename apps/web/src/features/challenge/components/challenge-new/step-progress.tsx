import { cn } from "@/shared/lib/utils";

import type { Step } from "./use-step-history";

const STEPS: Step[] = [1, 2, 3];

/**
 * 만들기 단계 진행 막대(Figma "Progress Indicator" 7642:30370). 현재 단계까지 주황색으로 채운다.
 * 막대는 장식으로 감추고, 스크린리더에는 단계가 바뀔 때마다 "3단계 중 n단계"를 읽어 준다.
 */
export default function StepProgress({ step }: { step: Step }) {
  return (
    <div className="flex h-[34px] shrink-0 items-center gap-1 px-4">
      <p role="status" className="sr-only">
        {`${STEPS.length}단계 중 ${step}단계`}
      </p>
      {STEPS.map((item) => (
        <span
          key={item}
          aria-hidden
          className={cn(
            "h-1 flex-1 rounded-full",
            item <= step ? "bg-surface-brand" : "bg-surface-tertiary",
          )}
        />
      ))}
    </div>
  );
}
