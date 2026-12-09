import type { ReactNode } from "react";

type ConditionRowProps = {
  /** 라벨과 조작 요소를 잇는 id. 라벨을 aria-labelledby로 연결할 때 쓴다. */
  id: string;
  label: string;
  description: string;
  required?: boolean;
  error?: string;
  /** 오른쪽 조작 요소(스위치, 스테퍼) */
  children: ReactNode;
};

/**
 * 모집 조건의 한 줄(Figma "row", 위아래 12). 왼쪽(폭 180)에 라벨 16 Bold·설명 12, 오른쪽에 조작 요소를 둔다.
 */
export default function ConditionRow({
  id,
  label,
  description,
  required,
  error,
  children,
}: ConditionRowProps) {
  return (
    <div className="flex flex-col gap-1 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex w-[180px] min-w-0 flex-col gap-1">
          <span
            id={`${id}-label`}
            className="text-label-lg font-title text-fg-neutral flex items-start gap-0.5 px-0.5"
          >
            {label}
            {required && (
              <span aria-hidden className="text-danger">
                *
              </span>
            )}
          </span>
          <span
            id={`${id}-description`}
            className="text-body-xs font-body-normal text-fg-secondary px-0.5 break-keep"
          >
            {description}
          </span>
        </div>
        <div className="shrink-0">{children}</div>
      </div>
      {error && (
        <p role="alert" className="text-body-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
