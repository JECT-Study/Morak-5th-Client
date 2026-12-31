import { todayKst } from "@/shared/lib/date";

/** 인증 피드만 한 시간 이내의 제출을 상대 시각으로 표시한다. 그 외에는 기존 시각을 쓴다. */
export const formatRecentSubmission = (submittedAt: string, now: Date) => {
  const minutes = Math.floor((now.getTime() - Date.parse(submittedAt)) / 60_000);
  if (minutes === 0) return "방금";
  return minutes > 0 && minutes < 60 ? `${minutes}분전` : "";
};

/** 스토리의 제출 시각(KST). 오늘 것은 "오늘 06:02", 지난 날짜는 시안이 없어 "06:02"만 보인다. */
export const formatStoryTime = (submittedAt: string, now = new Date()) => {
  const date = new Date(submittedAt);
  const time = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
  return todayKst(date) === todayKst(now) ? `오늘 ${time}` : time;
};
