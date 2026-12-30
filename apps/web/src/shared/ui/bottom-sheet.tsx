"use client";

import type { ComponentProps, ReactNode } from "react";
import { Drawer } from "vaul";

type BottomSheetProps = {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  /** 시트 제목. 스크린리더가 대화상자 이름으로 읽는다. */
  title: string;
  /**
   * false면 바깥 누르기·Esc·끌어내리기로 닫히지 않는다(약관 동의처럼 꼭 끝내야 하는 시트).
   * 기본 true
   */
  dismissible?: boolean;
  /** 시트가 닫힐 때 포커스를 돌려줄 곳을 직접 정할 때 쓴다. 기본은 시트를 연 요소로 돌아간다. */
  onCloseAutoFocus?: ComponentProps<typeof Drawer.Content>["onCloseAutoFocus"];
  /** 제목 오른쪽 버튼(닫기 등). 넣으면 Figma "bottom_sheet__atomic"처럼 제목이 20px로 커진다. */
  action?: ReactNode;
  /** 하단 버튼 영역을 지정하면 시안의 푸터 여백을 적용한다. */
  footer?: ReactNode;
  children: ReactNode;
};

/**
 * 아래에서 올라오는 공통 시트(Figma JDS "🔨 Sheet"). JDS 패키지에 아직 없어 vaul로 만든다.
 * vaul은 radix Dialog 위에 만들어져 포커스 가두기·Esc·뒤 스크롤 막기를 그대로 하고,
 * 끌어내려 닫기와 열림·닫힘 애니메이션을 더한다.
 * JDS에 Sheet가 나오면 이 파일 안쪽만 바꾼다.
 */
export default function BottomSheet({
  open,
  onOpenChange,
  title,
  dismissible = true,
  onCloseAutoFocus,
  action,
  footer,
  children,
}: BottomSheetProps) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} dismissible={dismissible}>
      <Drawer.Portal>
        {/* 검정 50%. 위에 팝업(Modal)이 뜨면 팝업 배경이 시트까지 덮으므로 투명하게 해 두 번 어두워지지 않게 한다. */}
        <Drawer.Overlay className="bg-static-black/50 fixed inset-0 z-40 transition-colors duration-150 [body:has([data-modal-overlay][data-state=open])_&]:bg-transparent" />
        <Drawer.Content
          aria-describedby={undefined}
          onCloseAutoFocus={onCloseAutoFocus}
          className="bg-surface-primary rounded-t-20 max-w-app shadow-sheet fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[100dvh] w-full flex-col outline-none"
        >
          {/* 아래 여백은 시안대로 버튼에서 화면 아래까지 40(홈 막대 34 포함). */}
          <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pt-2 pb-[max(40px,calc(var(--safe-area-bottom)+6px))]">
            {/* Figma 손잡이(36×4). vaul은 시트 전체를 끌 수 있어 손잡이는 모양만 둔다. */}
            <div
              aria-hidden
              className="rounded-max bg-surface-secondary-pressed mx-auto h-1 w-9 shrink-0"
            />
            {action ? (
              <div className="flex items-center gap-4 pt-4">
                <Drawer.Title className="text-title-2 font-title text-fg-neutral min-w-0 flex-1">
                  {title}
                </Drawer.Title>
                <div className="text-fg-neutral flex size-[34px] shrink-0 items-center justify-center">
                  {action}
                </div>
              </div>
            ) : (
              <Drawer.Title className="text-title-1 font-title text-fg-primary">
                {title}
              </Drawer.Title>
            )}
            {children}
            {footer && <div className="pt-1">{footer}</div>}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
