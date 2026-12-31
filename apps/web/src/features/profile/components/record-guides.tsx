"use client";

import Image from "next/image";
import { Popover } from "radix-ui";
import { useLayoutEffect, useState, type ComponentProps, type ReactNode } from "react";

import BottomSheet from "@/shared/ui/bottom-sheet";
import { CloseIcon, InfoIcon } from "@/shared/ui/icons";

/** 단계 경계는 서버 `MorakiStage`(경계값은 높은 단계)와 같다. 내 단계는 계산하지 않고 서버 값을 쓴다. */
const STAGES = [
  { stage: 1, range: ["30%미만"] },
  { stage: 2, range: ["30%이상", "60%미만"] },
  { stage: 3, range: ["60%이상", "85%미만"] },
  { stage: 4, range: ["85%이상", "95%미만"] },
  { stage: 5, range: ["95%이상"] },
];

/** 단계별 모락이 그림(64×48). 마이페이지 홈과 안내 시트가 같은 그림을 쓴다. */
export const stageImage = (stage: number) => `/images/morak-stage-${stage}.svg`;

/** 떠난 화면은 Activity로 남는다. 다시 들어왔을 때 안내가 열려 있지 않게 떠날 때 닫는다. */
function useGuideOpen() {
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => () => setOpen(false), []);
  return [open, setOpen] as const;
}

/** 수치 아래 이름과 설명 아이콘. 이름까지 한 버튼이다(Figma `Tooltip/label`). */
function GuideButton({
  label,
  icon = <InfoIcon aria-hidden className="text-icon-sub size-3.5" />,
  ...props
}: { label: string; icon?: ReactNode } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={`${label} 설명`}
      className="text-body-sm font-body-normal text-fg-secondary focus-visible:ring-line-focus rounded-4 flex items-center gap-1 whitespace-nowrap focus-visible:ring-2 focus-visible:outline-none"
      {...props}
    >
      {label}
      {icon}
    </button>
  );
}

/** 개인 인증률 안내 시트(Figma `4220:22122`). stage가 있으면 그 단계에 "내 모락이"를 붙인다. */
export function RateGuide({ stage }: { stage: number | null }) {
  const [open, setOpen] = useGuideOpen();
  return (
    <>
      <GuideButton label="개인 인증률" aria-haspopup="dialog" onClick={() => setOpen(true)} />
      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        title="개인 인증률 안내"
        action={
          <button type="button" aria-label="닫기" onClick={() => setOpen(false)}>
            <CloseIcon aria-hidden className="size-7" />
          </button>
        }
      >
        {/* 시안의 시트 높이(370)에 맞춘 아래 여백(공통 시트의 40에 6을 더함). */}
        <div className="text-body-sm font-body-normal text-fg-primary flex flex-col gap-5 pb-1.5 break-keep">
          <p>
            내가 해야 했던 인증 중 승인된 인증의 비율이에요. 미제출은 포함하고 의무 면제일은
            제외해요. 팀 달성률과는 달라요.
          </p>
          <section aria-labelledby="moraki-stages-title" className="flex flex-col gap-2">
            <h3 id="moraki-stages-title" className="text-title-0 font-title text-fg-neutral">
              모락이의 다섯 가지 모습
            </h3>
            <p>내 인증률에 따라 모락이의 모습이 달라져요.</p>
            <ol className="flex gap-1">
              {STAGES.map((item) => (
                <li
                  key={item.stage}
                  aria-current={item.stage === stage || undefined}
                  className="text-caption-xs text-fg-neutral flex min-w-0 flex-1 flex-col items-center gap-2 text-center"
                >
                  <Image
                    src={stageImage(item.stage)}
                    alt=""
                    width={64}
                    height={48}
                    className="max-w-none"
                  />
                  <span>
                    {item.range.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </span>
                  {item.stage === stage && (
                    <span className="bg-surface-brand-subtle-hover text-fg-primary rounded-max px-1.5 py-0.5 whitespace-nowrap">
                      내 모락이
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </BottomSheet>
    </>
  );
}

/**
 * 누적 완주·중도 실패 말풍선(Figma `4261:35161`·`3952:20349`). 아이콘 아래에 뜨고 바깥을 누르거나 Esc로 닫힌다.
 * align="end"면 화면 오른쪽 끝 항목이라 말풍선을 왼쪽으로 펼치고 꼬리를 오른쪽 모서리에 붙인다.
 */
export function CountGuide({
  label,
  align = "center",
  children,
}: {
  label: string;
  align?: "center" | "end";
  children: ReactNode;
}) {
  const [open, setOpen] = useGuideOpen();
  const end = align === "end";
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <GuideButton
          label={label}
          icon={
            <Popover.Anchor asChild>
              <InfoIcon aria-hidden className="text-icon-sub size-3.5" />
            </Popover.Anchor>
          }
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label={`${label} 설명`}
          side="bottom"
          align={align}
          alignOffset={end ? 7 : 0}
          sideOffset={end ? 17 : 11}
          collisionPadding={4}
          className={`group bg-surface-inverse text-fg-inverse text-body-sm font-body-normal rounded-8 z-30 flex w-[254px] flex-col gap-1 px-3 py-2 outline-none ${end ? "data-[side=bottom]:rounded-tr-none data-[side=top]:rounded-br-none" : ""}`}
        >
          {end ? (
            // Popover.Arrow는 아이콘 가운데를 못 가리키면 숨는데, 시안의 꼬리는 모서리에 붙어 직접 그린다.
            <svg
              aria-hidden
              viewBox="0 0 7 6"
              className="fill-surface-inverse absolute right-0 h-1.5 w-[7px] group-data-[side=bottom]:-top-1.5 group-data-[side=top]:-bottom-1.5 group-data-[side=top]:-scale-y-100"
            >
              <path d="M7 0V6H0Z" />
            </svg>
          ) : (
            <Popover.Arrow className="fill-surface-inverse" width={10} height={6} />
          )}
          <p className="font-title">{label}란?</p>
          <p>{children}</p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
