"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useChatIdentity, useChatList } from "@/features/chat/use-chat-list";
import { cn } from "@/shared/lib/utils";
import { useHaptic } from "@/shared/native/use-haptic";

// Figma 컴포넌트 "bottom nevibar" 순서. 아이콘은 Figma "icon nevi"(vuesax bold)의 비활성·활성 그림이다.
const TABS = [
  { href: "/", label: "내 챌린지", icon: "home" },
  { href: "/challenges", label: "모집 중", icon: "flag" },
  { href: "/chats", label: "채팅", icon: "message" },
  { href: "/shop", label: "상점", icon: "shop" },
  { href: "/my", label: "마이페이지", icon: "profile" },
] as const;

/** 탭 주소(왼쪽부터). 탭을 옮길 때 화면이 들어오는 방향을 정하는 데도 쓴다. */
export const TAB_HREFS: readonly string[] = TABS.map(({ href }) => href);

/**
 * 하단 탭바(Figma "Bottom Navigation"). 흰 바탕 + 위쪽 구분선(#ececec), 탭 높이 70px + 하단 안전 영역.
 * 탭 레이아웃이 그만큼 아래 여백을 둔다. 지금 탭은 아이콘·글자가 진하고(#2f3036), 나머지 글자는 #76767a다.
 */
export default function TabBar() {
  const pathname = usePathname();
  const haptic = useHaptic();
  const identity = useChatIdentity();
  const userId = !identity.isError ? identity.data?.userId : undefined;
  const rooms = useChatList(userId, "ONGOING");
  const hasUnread =
    userId !== undefined &&
    !rooms.isError &&
    (rooms.data?.rooms.some((room) => room.unreadCount > 0) ?? false);

  return (
    <nav
      aria-label="주요 메뉴"
      className="max-w-app border-line-subtle bg-background-primary fixed inset-x-0 bottom-0 z-10 mx-auto border-t pb-[var(--safe-area-bottom)]"
    >
      <ul className="flex">
        {TABS.map(({ href, label, icon }) => {
          const active = pathname === href;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                // 다른 탭으로 옮길 때만 가볍게 진동한다(앱 네이티브 햅틱, 브라우저는 지원할 때만).
                onClick={active ? undefined : () => haptic("light")}
                className={cn(
                  "text-caption-xs font-body-normal flex h-[70px] flex-col items-center justify-center gap-1",
                  "focus-visible:ring-line-focus focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset",
                  active ? "text-fg-neutral" : "text-fg-tertiary",
                )}
              >
                <span className="relative">
                  <Image
                    src={`/icons/nav/${icon}-${active ? "active" : "inactive"}.svg`}
                    alt=""
                    width={24}
                    height={24}
                  />
                  {href === "/chats" && hasUnread && (
                    <span
                      aria-hidden
                      className="bg-surface-brand border-surface-primary absolute top-px left-[18px] size-2 rounded-full border"
                    />
                  )}
                </span>
                {label}
                {href === "/chats" && hasUnread && <span className="sr-only">새 메시지 있음</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
