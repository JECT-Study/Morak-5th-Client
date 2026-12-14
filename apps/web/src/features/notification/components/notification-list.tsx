"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";

import LoginPrompt from "@/features/auth/components/login-prompt";
import { ApiError } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import {
  formatNotificationTime,
  groupNotificationsByDate,
  notificationIcon,
  toNotificationPath,
} from "../notification-link";
import type { AppNotification } from "../types";
import {
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotificationCount,
} from "../use-notifications";

/**
 * 앱 안 알림함(위키 8절, 시안 3440:37409·5131:43093). 최신순으로 날짜별로 묶고, 안 읽은 알림은 시각 옆 점으로 표시한다.
 * "확인 필요" 탭은 안 읽은 알림만 보인다(분류 기준이 정해지기 전까지 클라이언트에서 나눈다).
 * 누르면 읽음 처리하고 대상 화면으로 이동한다. 삭제는 없다(FE-O15 기본값).
 */
export default function NotificationList() {
  const router = useRouter();
  const {
    data,
    error,
    isPending,
    refetch,
    isRefetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useNotifications();
  const markRead = useMarkNotificationRead();
  const { data: unreadCount = 0 } = useUnreadNotificationCount(data !== undefined);

  if (isPending) {
    return (
      <div aria-busy="true" aria-label="알림을 불러오는 중" className="flex flex-col gap-2 p-4">
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} className="rounded-12 h-20" />
        ))}
      </div>
    );
  }

  if (error instanceof ApiError && error.status === 401) {
    return <LoginPrompt message="로그인하고 알림을 확인해 보세요." />;
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-4 px-4 py-16">
        <p className="text-body-md font-body-normal text-fg-tertiary">정보를 불러오지 못했어요.</p>
        <Button variant="outline" size="md" onClick={() => refetch()} disabled={isRefetching}>
          다시 시도
        </Button>
      </div>
    );
  }

  const notifications = data.pages.flatMap((page) => page.notifications);
  const unread = notifications.filter((notification) => !notification.read);

  const open = (notification: AppNotification) => {
    if (!notification.read) markRead.mutate(notification.id);
    const path = toNotificationPath(notification);
    if (path) router.push(path);
  };

  return (
    <div className="flex flex-1 flex-col">
      <Tabs defaultValue="all" className="flex flex-1 flex-col">
        <TabsList className="px-4">
          <TabsTrigger value="all">전체</TabsTrigger>
          <TabsTrigger value="unread">확인 필요{unreadCount > 0 && unreadCount}</TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="flex flex-1 flex-col">
          <NotificationGroups notifications={notifications} onOpen={open} />
        </TabsContent>
        <TabsContent value="unread" className="flex flex-1 flex-col">
          <NotificationGroups notifications={unread} onOpen={open} />
        </TabsContent>
      </Tabs>
      {hasNextPage && (
        <div className="flex justify-center p-4">
          <Button
            variant="outline"
            size="md"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
          >
            {isFetchingNextPage ? <Spinner size={20} /> : "더 보기"}
          </Button>
        </div>
      )}
    </div>
  );
}

/** 알림 없음(시안 3762:40591) */
function NotificationEmpty() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <Image src="/images/notification-empty.svg" alt="" width={80} height={80} />
      <div className="flex flex-col gap-[5px]">
        <p className="text-title-1 font-title text-fg-neutral">새로운 소식이 없습니다!</p>
        <p className="text-body-lg font-body-normal text-fg-secondary">
          현재 새로운 소식이 없습니다!
        </p>
      </div>
    </div>
  );
}

type NotificationGroupsProps = {
  notifications: AppNotification[];
  onOpen: (notification: AppNotification) => void;
};

/** 날짜 묶음 목록(Notifications/section). 묶음 사이 16, 제목과 목록 사이 4 */
function NotificationGroups({ notifications, onOpen }: NotificationGroupsProps) {
  if (notifications.length === 0) return <NotificationEmpty />;

  return (
    <div className="flex flex-col gap-4 px-4 pt-6 pb-3">
      {groupNotificationsByDate(notifications).map((group) => (
        <section key={group.key} className="flex flex-col gap-1">
          <h2 className="text-body-md font-title text-fg-neutral">{group.label}</h2>
          <ul className="flex flex-col">
            {group.notifications.map((notification) => (
              <li key={notification.id}>
                <NotificationRow notification={notification} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

type NotificationRowProps = {
  notification: AppNotification;
  onOpen: (notification: AppNotification) => void;
};

/** 알림 한 줄(Notification 5131:43174): 종류 아이콘 28 · 제목/시각/안 읽음 점 · 내용 */
function NotificationRow({ notification, onOpen }: NotificationRowProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(notification)}
      className="active:bg-surface-secondary-pressed flex w-full items-start gap-2 py-3 text-left"
    >
      <Image
        src={notificationIcon(notification.type)}
        alt=""
        width={28}
        height={28}
        className="shrink-0"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center justify-between gap-2">
          <span className="text-title-0 font-title text-fg-neutral truncate">
            {!notification.read && <span className="sr-only">읽지 않음, </span>}
            {notification.title}
          </span>
          <span className="flex shrink-0 items-start gap-1">
            <span className="text-body-xs font-body-normal text-fg-tertiary">
              {formatNotificationTime(notification.createdAt)}
            </span>
            {!notification.read && (
              <span aria-hidden className="bg-surface-brand rounded-max size-2 shrink-0" />
            )}
          </span>
        </span>
        <span className="text-body-md font-body-normal text-fg-secondary break-keep">
          {notification.body}
        </span>
      </span>
    </button>
  );
}
