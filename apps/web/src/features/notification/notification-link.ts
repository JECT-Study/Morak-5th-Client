import type { AppNotification, NotificationType } from "./types";

/**
 * 알림을 눌렀을 때 갈 경로(위키 8절). 이동할 곳이 없으면 null.
 * - 신청 무효(#3)·참여 신청 접수(#13), 방장: 참여 신청 관리에서 확인한다.
 * - 그 밖의 챌린지 알림: 챌린지 상세.
 * TODO: 시작 보류 대응·판정·퇴장 공지 상세 화면이 생기면 종류별로 나눈다.
 */
export const toNotificationPath = ({ type, targetType, targetId }: AppNotification) => {
  if (targetType !== "CHALLENGE" || targetId === null) return null;
  if (type === "APPLICATION_INVALIDATED" || type === "PARTICIPATION_REQUESTED") {
    return `/challenges/${targetId}/manage/requests`;
  }
  return `/challenges/${targetId}`;
};

const TIME_ZONE = "Asia/Seoul";
const dateKey = (date: Date) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE }).format(date);

/** 알림 시각(시안 3440:37409). 오늘이면 "21:00", 아니면 "11월 17일"(한국 시간) */
export const formatNotificationTime = (createdAt: string, now = new Date()) => {
  const date = new Date(createdAt);
  if (dateKey(date) === dateKey(now)) {
    return date.toLocaleTimeString("ko-KR", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: TIME_ZONE,
    });
  }
  return date.toLocaleDateString("ko-KR", { month: "long", day: "numeric", timeZone: TIME_ZONE });
};

/** 날짜 묶음 제목. 오늘이면 "오늘", 아니면 "10월 8일"(한국 시간) */
const formatGroupLabel = (date: Date, now: Date) =>
  dateKey(date) === dateKey(now)
    ? "오늘"
    : date.toLocaleDateString("ko-KR", { month: "long", day: "numeric", timeZone: TIME_ZONE });

/** 최신순 알림을 한국 시간 날짜별로 묶는다. 순서는 그대로 둔다. */
export const groupNotificationsByDate = (notifications: AppNotification[], now = new Date()) => {
  const groups: { key: string; label: string; notifications: AppNotification[] }[] = [];
  for (const notification of notifications) {
    const date = new Date(notification.createdAt);
    const key = dateKey(date);
    const last = groups.at(-1);
    if (last?.key === key) last.notifications.push(notification);
    else groups.push({ key, label: formatGroupLabel(date, now), notifications: [notification] });
  }
  return groups;
};

/**
 * 알림 종류 아이콘(Grapic/Notification 5145:3696). 시안의 7종 중 지금 백엔드 종류에 맞는 것만 쓴다.
 * 포인트 지급·인증 승인·인증 마감 알림은 백엔드 종류가 아직 없다. 정해지지 않은 종류는 종(마감) 아이콘.
 */
const ICONS = {
  rejected: "/icons/notification/rejected.svg",
  approved: "/icons/notification/approved.svg",
  joinRequest: "/icons/notification/join-request.svg",
  challengeEnded: "/icons/notification/challenge-ended.svg",
  exitPolicy: "/icons/notification/exit-policy.svg",
  deadline: "/icons/notification/deadline.svg",
} as const;

export const notificationIcon = (type: NotificationType) => {
  switch (type) {
    case "CERTIFICATION_REJECTED":
    case "PARTICIPATION_REJECTED":
      return ICONS.rejected;
    case "PARTICIPATION_APPROVED":
      return ICONS.approved;
    case "PARTICIPATION_REQUESTED":
    case "APPLICATION_INVALIDATED":
      return ICONS.joinRequest;
    case "EARLY_ENDED":
    case "CHALLENGE_DISCARDED":
    case "CHALLENGE_AUTO_DISCARDED":
      return ICONS.challengeEnded;
    case "EXPELLED":
      return ICONS.exitPolicy;
    default:
      return ICONS.deadline;
  }
};

/**
 * "확인 필요" 탭(안 읽은 알림)을 다음 페이지에서 더 모아야 하는지.
 * 서버 목록에 읽음 필터가 없어 불러온 페이지에서 거르므로, 안 읽은 수(unread-count)만큼 모일 때까지 이어 불러온다.
 * 안 읽은 수를 아직 모르면 다음 페이지가 있는 동안 더 불러온다.
 */
export const needsMoreUnread = ({
  loadedUnread,
  unreadCount,
  hasNextPage,
}: {
  loadedUnread: number;
  unreadCount: number | undefined;
  hasNextPage: boolean;
}) => hasNextPage && (unreadCount === undefined || loadedUnread < unreadCount);
