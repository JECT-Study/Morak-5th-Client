import { todayKst } from "@/shared/lib/date";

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
