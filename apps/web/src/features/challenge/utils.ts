import { todayKst } from "@/shared/lib/date";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** "2026-10-01" → "10.01 (수)" */
export const formatShortDate = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);
  // 서버(UTC)와 브라우저(KST)에서 요일이 같게 나오도록 UTC 기준으로 계산한다.
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${String(month).padStart(2, "0")}.${String(day).padStart(2, "0")} (${weekday})`;
};

/** "10.01 (수) ~ 10.14 (화)" */
export const formatPeriod = (startDate: string, endDate: string) =>
  `${formatShortDate(startDate)} ~ ${formatShortDate(endDate)}`;

/** "2026-10-20" → "10월 20일" */
export const formatMonthDay = (date: string) => {
  const [, month, day] = date.split("-").map(Number);
  return `${month}월 ${day}일`;
};

/** 시작일·종료일을 모두 포함한 기간(일). "2026-10-20" ~ "2026-11-16" → 28 */
export const countDays = (startDate: string, endDate: string) =>
  Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86_400_000) + 1;

/** "10월 20일 ~ 11월 16일 (4주)". 7일 단위가 아니면 "(10일)"처럼 일로 쓴다. */
export const formatPeriodWithDuration = (startDate: string, endDate: string) => {
  const days = countDays(startDate, endDate);
  const duration = days % 7 === 0 ? `${days / 7}주` : `${days}일`;
  return `${formatMonthDay(startDate)} ~ ${formatMonthDay(endDate)} (${duration})`;
};

/** 9 → "D-9", 0 → "D-Day" */
export const formatDDay = (remainingDays: number) =>
  remainingDays === 0 ? "D-Day" : `D-${remainingDays}`;

/** 한국 날짜 기준 시작일까지 남은 일수. 지난 날짜는 D+N으로 표시한다. */
export const formatStartDDay = (startDate: string, now: Date) => {
  const koreaDate = todayKst(now);
  const days = Math.round((Date.parse(startDate) - Date.parse(koreaDate)) / 86_400_000);
  return days < 0 ? `D+${-days}` : formatDDay(days);
};

/** 승인 대기 카드의 마지막 단계. "시작 D-3", 당일이거나 지났으면 "시작 D-DAY", 시작 보류면 "시작 보류" */
export const formatApprovalStart = (startDate: string, startHeld: boolean, today: string) => {
  if (startHeld) return "시작 보류";
  const days = Math.round((Date.parse(startDate) - Date.parse(today)) / 86_400_000);
  return days > 0 ? `시작 D-${days}` : "시작 D-DAY";
};

/** 5000 → "5,000원" */
export const formatWon = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;
