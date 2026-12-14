"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { canGoBackInApp } from "@/shared/navigation/history";
import { IconButton } from "@/shared/ui/icon-button";

type AppHeaderProps = {
  /** 제목. 홈처럼 로고를 제목 자리에 둘 때는 요소를 넘긴다. */
  title: ReactNode;
  /** 제목 옆에 말줄임 없이 표시할 내용. */
  titleSuffix?: ReactNode;
  /**
   * 제목 아래 보조 줄(예: 채팅방 공개 여부). 가운데 제목 헤더에서만 쓰며,
   * 있으면 Figma Type=Chating처럼 위아래 8·좌우 4 여백을 둬 헤더가 65px(선 포함)이 된다.
   */
  subtitle?: ReactNode;
  /** 하위 화면이면 왼쪽에 뒤로가기 버튼을 보인다. */
  nested?: boolean;
  /**
   * 탭 화면이 아닌데 뒤로가기가 없는 화면(온보딩 첫 단계 등)도 제목을 가운데에 둔다.
   * nested면 자동으로 가운데 제목이라 따로 주지 않아도 된다.
   */
  centered?: boolean;
  /** 뒤로가기를 직접 처리할 때(예: 온보딩 단계 되돌리기). 없으면 브라우저 뒤로가기 */
  onBack?: () => void;
  /** 뒤로가기를 누르면 항상 이 주소로 보낼 때(서버 컴포넌트에서 onBack 대신). 예) 챌린지 상세 → 목록 */
  backHref?: string;
  /** 뒤로가기 아이콘을 화면 시안에 맞게 바꿀 때 사용한다. */
  backIcon?: ReactNode;
  /** 헤더 아래 구분선을 감춘다. */
  borderless?: boolean;
  /** 오른쪽 아이콘 버튼. 한 칸은 48×48(Figma icon 슬롯)이다. */
  suffixAction?: ReactNode;
  /** 제목을 시각적으로 감추고 구분선을 제거하는 상세 화면 헤더 */
  minimal?: boolean;
};

/** 오른쪽 아이콘 칸. 아이콘 버튼을 Figma 슬롯 크기(48×48, 아이콘 24)로 맞춘다. */
const ACTIONS_CLASS = "flex shrink-0 items-center [&_[data-slot=icon-button]]:size-12";

/**
 * 화면 상단 헤더(Figma "Header"). 상단에 고정하고, 배경은 화면 배경을 이어받는다.
 * - 탭 화면(Type=Logo·Recruiting·Chat·Mypage·Shop): 상태바 아래 48px 줄에 제목(24px Bold)과 오른쪽 아이콘 칸.
 * - 하위 화면(Type=Default): 왼쪽 뒤로가기(arrow-left) · 가운데 제목(18px Bold) · 오른쪽 칸. 높이 48.
 *   제목이 정확히 가운데 오도록 좌우 칸을 같은 너비(48)로 둔다.
 */
export default function AppHeader({
  title,
  titleSuffix,
  subtitle,
  nested = false,
  centered = false,
  onBack,
  backHref,
  backIcon,
  borderless = false,
  suffixAction,
  minimal = false,
}: AppHeaderProps) {
  const router = useRouter();

  // 딥링크로 바로 들어와 앱 안 기록이 없으면 홈으로 보낸다.
  const handleBack =
    onBack ??
    (() => {
      if (backHref) router.replace(backHref);
      else if (canGoBackInApp()) router.back();
      else router.replace("/");
    });

  if (nested || centered) {
    return (
      <header
        className={`sticky top-0 z-10 bg-inherit pt-[var(--safe-area-top)] ${nested && !minimal && !borderless ? "border-line-subtle border-b" : ""}`}
      >
        <div
          className={`grid h-12 items-center ${minimal ? "grid-cols-[3rem_minmax(0,1fr)_auto] px-1" : "grid-cols-[3rem_minmax(0,1fr)_3rem]"} ${subtitle ? "box-content px-1 py-2" : ""}`}
        >
          <div className="flex items-center">
            {nested && (
              <IconButton aria-label="뒤로 가기" size="lg" onClick={handleBack}>
                {backIcon ?? <ArrowLeft aria-hidden />}
              </IconButton>
            )}
          </div>
          <div className="flex min-w-0 flex-col items-center gap-1">
            <h1
              className={
                minimal
                  ? "sr-only"
                  : "text-title-1 font-title text-fg-neutral flex w-full min-w-0 items-center justify-center gap-1"
              }
            >
              <span className="truncate">{title}</span>
              {titleSuffix}
            </h1>
            {subtitle}
          </div>
          <div className={`${ACTIONS_CLASS} justify-end`}>{suffixAction}</div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-10 bg-inherit pt-[var(--safe-area-top)]">
      <div className="flex h-12 items-center pl-4">
        <h1 className="text-title-3 font-title text-fg-primary min-w-0 flex-1 truncate">{title}</h1>
        {suffixAction && <div className={ACTIONS_CLASS}>{suffixAction}</div>}
      </div>
    </header>
  );
}
