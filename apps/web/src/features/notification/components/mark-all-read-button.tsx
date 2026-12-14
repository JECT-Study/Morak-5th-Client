"use client";

import { useMyInfo } from "@/features/auth/use-my-info";

import { useMarkAllNotificationsRead, useUnreadNotificationCount } from "../use-notifications";

/** 알림 헤더 오른쪽 "모두 읽음"(시안 3440:37409). 안 읽은 알림이 없으면 누를 수 없다. */
export default function MarkAllReadButton() {
  const { data: me } = useMyInfo();
  const { data: unreadCount = 0 } = useUnreadNotificationCount(!!me);
  const markAllRead = useMarkAllNotificationsRead();
  if (!me) return null;

  return (
    <button
      type="button"
      disabled={unreadCount === 0 || markAllRead.isPending}
      onClick={() => markAllRead.mutate()}
      className="text-label-md font-label-normal text-fg-brand disabled:text-fg-disabled flex h-12 shrink-0 items-center px-4 whitespace-nowrap"
    >
      모두 읽음
    </button>
  );
}
