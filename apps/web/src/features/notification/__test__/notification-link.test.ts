import { describe, expect, it } from "vitest";

import {
  formatNotificationTime,
  groupNotificationsByDate,
  needsMoreUnread,
  notificationIcon,
} from "../notification-link";
import type { AppNotification } from "../types";

const notification = (id: number, createdAt: string): AppNotification => ({
  id,
  type: "EXPELLED",
  title: "퇴장",
  body: "",
  targetType: null,
  targetId: null,
  read: false,
  createdAt,
});

// 한국 시간 2026-10-09 10:00
const NOW = new Date("2026-10-09T01:00:00Z");

describe("알림 시각", () => {
  it("오늘은 24시간 시각, 다른 날은 월·일로 보인다", () => {
    expect(formatNotificationTime("2026-10-08T12:00:00Z", NOW)).toBe("10월 8일");
    expect(formatNotificationTime("2026-10-08T15:30:00Z", NOW)).toBe("00:30");
    expect(formatNotificationTime("2026-10-08T23:05:00Z", NOW)).toBe("08:05");
  });
});

describe("날짜 묶음", () => {
  it("한국 시간 날짜별로 순서를 지켜 묶고 오늘은 '오늘'로 쓴다", () => {
    const groups = groupNotificationsByDate(
      [
        notification(3, "2026-10-08T16:00:00Z"),
        notification(2, "2026-10-08T14:00:00Z"),
        notification(1, "2026-10-07T03:00:00Z"),
      ],
      NOW,
    );
    expect(groups.map((group) => group.label)).toEqual(["오늘", "10월 8일", "10월 7일"]);
    expect(groups.map((group) => group.notifications.map(({ id }) => id))).toEqual([[3], [2], [1]]);
  });
});

describe("알림 종류 아이콘", () => {
  it("종류별 아이콘을 고르고 모르는 종류는 종 아이콘을 쓴다", () => {
    expect(notificationIcon("CERTIFICATION_REJECTED")).toBe("/icons/notification/rejected.svg");
    expect(notificationIcon("PARTICIPATION_REQUESTED")).toBe(
      "/icons/notification/join-request.svg",
    );
    expect(notificationIcon("EARLY_ENDED")).toBe("/icons/notification/challenge-ended.svg");
    expect(notificationIcon("EXPELLED")).toBe("/icons/notification/exit-policy.svg");
    expect(notificationIcon("SOMETHING_NEW")).toBe("/icons/notification/deadline.svg");
  });
});

describe("확인 필요 탭 이어 불러오기", () => {
  it("첫 페이지가 모두 읽음이어도 안 읽은 알림이 남았으면 다음 페이지를 불러온다", () => {
    expect(needsMoreUnread({ loadedUnread: 0, unreadCount: 3, hasNextPage: true })).toBe(true);
    expect(needsMoreUnread({ loadedUnread: 2, unreadCount: 3, hasNextPage: true })).toBe(true);
  });

  it("안 읽은 수만큼 모였거나 다음 페이지가 없으면 멈춘다", () => {
    expect(needsMoreUnread({ loadedUnread: 3, unreadCount: 3, hasNextPage: true })).toBe(false);
    expect(needsMoreUnread({ loadedUnread: 0, unreadCount: 3, hasNextPage: false })).toBe(false);
    expect(needsMoreUnread({ loadedUnread: 0, unreadCount: 0, hasNextPage: true })).toBe(false);
  });

  it("안 읽은 수를 아직 모르면 다음 페이지가 있는 동안 불러온다", () => {
    expect(needsMoreUnread({ loadedUnread: 0, unreadCount: undefined, hasNextPage: true })).toBe(
      true,
    );
  });
});
