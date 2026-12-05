import type { ChallengeListItem, RecruitingFilter } from "./recruiting-types";
import { countDays } from "./utils";

export type RecruitingSort = "deadline" | "latest" | "remaining";

/** 서버의 시작일, ID, 정원과 현재 인원으로 정렬한다. 동률은 입력 순서를 유지한다. */
export function filterAndSortChallenges(
  items: ChallengeListItem[],
  filter: RecruitingFilter,
  sort: RecruitingSort,
) {
  return items
    .filter((item) => {
      const days = countDays(item.startDate, item.endDate);
      return (
        (!filter.duration || (filter.duration === 30 ? days >= 30 : days === filter.duration)) &&
        (filter.maxPoint === undefined || item.pointAmount <= filter.maxPoint)
      );
    })
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const difference =
        sort === "deadline"
          ? a.item.startDate.localeCompare(b.item.startDate)
          : sort === "latest"
            ? b.item.id - a.item.id
            : a.item.capacity - a.item.currentCount - (b.item.capacity - b.item.currentCount);
      return difference || a.index - b.index;
    })
    .map(({ item }) => item);
}
