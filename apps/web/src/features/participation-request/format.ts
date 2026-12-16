const TIME_ZONE = "Asia/Seoul";

const dateKey = (date: Date) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE }).format(date);

/** "오후 3:30" */
const time = (date: Date) =>
  new Intl.DateTimeFormat("ko-KR", {
    timeZone: TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);

const monthDay = (date: Date) =>
  new Intl.DateTimeFormat("ko-KR", { timeZone: TIME_ZONE, month: "long", day: "numeric" }).format(
    date,
  );

/**
 * 신청 시각(Figma `7132:30515`, 한국 시간).
 * 1분 안이면 "방금", 1시간 안이면 "3분 전", 오늘·어제면 "오늘 오후 3:30"·"어제 오후 12:00",
 * 그 전이면 "10월 21일 오전 6:02".
 */
export const formatAppliedAt = (appliedAt: string, now = new Date()) => {
  const date = new Date(appliedAt);
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes >= 0 && minutes < 1) return "방금";
  if (minutes >= 1 && minutes < 60) return `${minutes}분 전`;
  const yesterday = new Date(now.getTime() - 86_400_000);
  const day =
    dateKey(date) === dateKey(now)
      ? "오늘"
      : dateKey(date) === dateKey(yesterday)
        ? "어제"
        : monthDay(date);
  return `${day} ${time(date)}`;
};
