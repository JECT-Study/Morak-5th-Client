"use client";

import { CloseIcon, ImagePlaceholderIcon } from "@/shared/ui/icons";
import { IconButton } from "@/shared/ui/icon-button";

import { useTodayCertificationBannerClosed } from "../today-certification-banner";

type TodayCertificationBannerProps = {
  /** 배너 본문. `todayCertificationMessage`로 만든다 */
  message: string;
};

/**
 * 홈 "오늘의 인증" 배너(Figma `7084:27462`). 오늘 인증이 남았을 때만 보이고,
 * 닫으면 그날(KST)에는 다시 보이지 않는다. 왼쪽 썸네일은 시안의 이미지 자리 표시 그대로다.
 */
export default function TodayCertificationBanner({ message }: TodayCertificationBannerProps) {
  const { closed, close } = useTodayCertificationBannerClosed();
  if (closed) return null;

  return (
    <section
      aria-label="오늘의 인증"
      className="bg-background-secondary rounded-16 mx-4 flex items-center gap-3 p-4"
    >
      <span className="bg-surface-tertiary rounded-12 text-icon-sub flex size-9 shrink-0 items-center justify-center">
        <ImagePlaceholderIcon aria-hidden className="size-3" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-title-0 font-title text-fg-neutral">오늘의 인증</p>
        <p className="text-body-md font-body-normal text-fg-secondary">{message}</p>
      </div>
      {/* 시안 아이콘 칸은 24px. 누르는 영역(32px)은 유지하고 바깥 여백으로 상쇄한다. */}
      <IconButton
        aria-label="오늘의 인증 안내 닫기"
        size="sm"
        onClick={close}
        className="text-icon-sub -m-1 [&_svg]:size-6"
      >
        <CloseIcon aria-hidden />
      </IconButton>
    </section>
  );
}
