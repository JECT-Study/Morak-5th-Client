"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";

import LoginPrompt from "@/features/auth/components/login-prompt";
import { ApiError } from "@/shared/api/client";
import { useInfiniteSentinel } from "@/shared/lib/use-infinite-sentinel";
import { usePushPermission } from "@/shared/native/use-push-permission";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import {
  formatNotificationTime,
  groupNotificationsByDate,
  needsMoreUnread,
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
 * 서버 목록에 읽음 필터가 없어, 확인 필요 탭은 안 읽은 수만큼 모일 때까지 다음 페이지를 이어 불러온다.
 * 목록 끝에 닿으면 다음 페이지를 불러온다(무한 스크롤, 시안에 "더 보기" 버튼 없음).
 * 누르면 읽음 처리하고 대상 화면으로 이동한다. 삭제는 없다(FE-O15 기본값).
 * 앱에서 기기 알림 권한을 거부했으면 목록 대신 알림 꺼짐 안내를 보인다(시안 5455:27741).
 * 아직 묻지 않은 경우와 브라우저에서는 목록을 그대로 보인다.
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
    isFetchNextPageError,
  } = useNotifications();
  const markRead = useMarkNotificationRead();
  const { data: unreadCount } = useUnreadNotificationCount(data !== undefined);
  const pushPermission = usePushPermission();

  if (error instanceof ApiError && error.status === 401) {
    return <LoginPrompt message="로그인하고 알림을 확인해 보세요." />;
  }

  if (error && !isFetchNextPageError) {
    return (
      <div className="flex flex-col items-center gap-4 px-4 py-16">
        <p className="text-body-md font-body-normal text-fg-tertiary">정보를 불러오지 못했어요.</p>
        <Button variant="outline" size="md" onClick={() => refetch()} disabled={isRefetching}>
          다시 시도
        </Button>
      </div>
    );
  }

  const notifications = data?.pages.flatMap((page) => page.notifications) ?? [];
  const unread = notifications.filter((notification) => !notification.read);
  const moreUnread = needsMoreUnread({ loadedUnread: unread.length, unreadCount, hasNextPage });

  const open = (notification: AppNotification) => {
    if (!notification.read) markRead.mutate(notification.id);
    const path = toNotificationPath(notification);
    if (path) router.push(path);
  };

  const listEnd = (enabled: boolean) => (
    <NotificationListEnd
      enabled={enabled}
      loadedCount={notifications.length}
      isFetching={isFetchingNextPage}
      isError={isFetchNextPageError}
      onLoadMore={() => fetchNextPage()}
    />
  );

  return (
    <div className="flex flex-1 flex-col">
      <Tabs defaultValue="all" className="flex flex-1 flex-col">
        <TabsList className="px-4">
          <TabsTrigger value="all">전체</TabsTrigger>
          <TabsTrigger value="unread">
            확인 필요
            {!!unreadCount && (
              <>
                <span className="sr-only">, 안 읽은 알림 </span>
                {unreadCount}
                <span className="sr-only">건</span>
              </>
            )}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="flex flex-1 flex-col">
          {pushPermission.off ? (
            <NotificationOff onTurnOn={pushPermission.turnOn} />
          ) : isPending ? (
            <NotificationSkeleton />
          ) : (
            <NotificationGroups notifications={notifications} onOpen={open} />
          )}
          {listEnd(!pushPermission.off && hasNextPage)}
        </TabsContent>
        <TabsContent value="unread" className="flex flex-1 flex-col">
          {/* 걸러진 결과가 아직 없어도 다음 페이지에 안 읽은 알림이 남았으면 빈 상태 대신 로딩을 보인다. */}
          {pushPermission.off ? (
            <NotificationOff onTurnOn={pushPermission.turnOn} />
          ) : isPending || (unread.length === 0 && moreUnread) ? (
            <NotificationSkeleton />
          ) : (
            <NotificationGroups notifications={unread} onOpen={open} />
          )}
          {listEnd(!pushPermission.off && moreUnread)}
        </TabsContent>
      </Tabs>
    </div>
  );
}

/** 로딩 중 행 모양(아이콘 28 + 두 줄) */
function NotificationSkeleton() {
  return (
    <div aria-busy="true" aria-label="알림을 불러오는 중" className="flex flex-col px-4 pt-6 pb-3">
      <Skeleton className="mb-1 h-5 w-10" />
      {[0, 1, 2, 3].map((key) => (
        <div key={key} className="flex items-start gap-2 py-3">
          <Skeleton className="rounded-max size-7 shrink-0" />
          <div className="flex flex-1 flex-col gap-1">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-5 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

type NotificationListEndProps = {
  /** 더 불러올지. false면 센티널을 두지 않는다 */
  enabled: boolean;
  /** 불러온 알림 수. 바뀌면 센티널을 다시 관찰해 화면이 덜 찼으면 이어 불러온다 */
  loadedCount: number;
  isFetching: boolean;
  isError: boolean;
  onLoadMore: () => void;
};

/** 목록 끝: 보이면 다음 페이지를 불러오고(무한 스크롤), 실패하면 다시 시도 버튼을 보인다. */
function NotificationListEnd({
  enabled,
  loadedCount,
  isFetching,
  isError,
  onLoadMore,
}: NotificationListEndProps) {
  const sentinelRef = useInfiniteSentinel<HTMLDivElement>(
    enabled && !isFetching && !isError,
    onLoadMore,
    [loadedCount],
  );
  if (!enabled) return null;

  if (isError) {
    return (
      <div className="flex justify-center p-4">
        <Button variant="outline" size="md" onClick={onLoadMore}>
          다시 시도
        </Button>
      </div>
    );
  }

  return (
    <div ref={sentinelRef} className="flex justify-center p-4">
      {isFetching && <Spinner size={20} />}
    </div>
  );
}

/** 안내 묶음을 시안처럼 화면 전체의 가운데에 둔다. 위의 상태바·헤더(48)·탭(48)만큼 아래를 비운다. */
const EMPTY_CLASS =
  "flex flex-1 flex-col items-center justify-center gap-6 px-4 pb-[calc(var(--safe-area-top)+96px)] text-center";

/** 알림 없음(시안 3762:40591) */
function NotificationEmpty() {
  return (
    <div className={EMPTY_CLASS}>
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

/** 앱 알림 권한 거부(시안 5455:27741). 알림켜기는 기기 설정을 연다. */
function NotificationOff({ onTurnOn }: { onTurnOn: () => void }) {
  return (
    <div className={EMPTY_CLASS}>
      <Image src="/images/notification-empty.svg" alt="" width={80} height={80} />
      <div className="flex flex-col items-center gap-4">
        <div className="flex flex-col gap-[5px]">
          <p className="text-title-1 font-title text-fg-neutral">알림이 꺼져있어요</p>
          <p className="text-body-lg font-body-normal text-fg-secondary">
            알림 권한 허용이 필요해요
          </p>
        </div>
        <Button size="md" onClick={onTurnOn}>
          알림켜기
        </Button>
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
      className="active:bg-surface-secondary-pressed focus-visible:ring-line-focus flex w-full items-start gap-2 py-3 text-left focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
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
