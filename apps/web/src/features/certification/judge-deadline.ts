import { addDays, todayKst } from "@/shared/lib/date";

import type { PendingJudgment } from "./types";

/**
 * 인증 관리의 판정 마감 안내(Figma "Callout/" `7255:37801`). 서버의 마감(인증 다음 날 낮 12시)을 그대로 쓴다.
 * 마감이 다른 인증이 섞여 있으면 가장 이른 마감과 그 건수만 알린다. 마감이 남은 인증이 없으면 null.
 */
export const judgeDeadlineText = (
  items: Pick<PendingJudgment, "judgeDueAt">[],
  now = new Date(),
) => {
  const days = items
    .map((item) => new Date(item.judgeDueAt))
    .filter((due) => due > now)
    .map((due) => todayKst(due))
    .sort();
  if (days.length === 0) return null;
  const [first] = days;
  const count = days.filter((day) => day === first).length;
  const today = todayKst(now);
  const [, month, date] = first.split("-").map(Number);
  const label =
    first === today ? "오늘" : first === addDays(today, 1) ? "내일" : `${month}월 ${date}일`;
  return `${label} 낮 12시까지 ${count < items.length ? `${count}건을 ` : ""}판정해 주세요`;
};
