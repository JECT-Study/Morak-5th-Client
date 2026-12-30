import { CHALLENGE_CATEGORIES } from "./create-schema";
import type { RecruitingSort } from "./recruiting-filter";
import type { RecruitingFilter } from "./recruiting-types";

/**
 * 모집 중 탭의 검색 조건을 URL 쿼리로 주고받는다.
 * 상세에 다녀와도(뒤로가기) 조건이 남도록 화면 상태 대신 주소에 둔다.
 * 예) /challenges?category=STUDY&duration=7&maxPoint=2000&q=기상&sort=latest
 */
const DURATIONS = [7, 14, 30] as const;
const SORTS: RecruitingSort[] = ["deadline", "latest", "remaining"];
/** 참여 포인트 상한. 이 값 이하는 모든 챌린지라 조건이 없는 것과 같다. */
const POINT_LIMIT = 5000;
const DEFAULT_SORT: RecruitingSort = "deadline";

type Params = { get(name: string): string | null };

export function parseRecruitingQuery(params: Params): {
  filter: RecruitingFilter;
  sort: RecruitingSort;
} {
  const filter: RecruitingFilter = {};

  const category = params.get("category");
  if (category && (CHALLENGE_CATEGORIES as readonly string[]).includes(category)) {
    filter.category = category as RecruitingFilter["category"];
  }

  const keyword = params.get("q")?.trim();
  if (keyword) filter.keyword = keyword;

  const duration = Number(params.get("duration"));
  if ((DURATIONS as readonly number[]).includes(duration)) {
    filter.duration = duration as RecruitingFilter["duration"];
  }

  const maxPointRaw = params.get("maxPoint");
  const maxPoint = maxPointRaw === null || maxPointRaw === "" ? NaN : Number(maxPointRaw);
  if (Number.isInteger(maxPoint) && maxPoint >= 0 && maxPoint < POINT_LIMIT)
    filter.maxPoint = maxPoint;

  const sortRaw = params.get("sort");
  const sort = SORTS.find((value) => value === sortRaw) ?? DEFAULT_SORT;

  return { filter, sort };
}

export function toRecruitingQuery(filter: RecruitingFilter, sort: RecruitingSort): string {
  const params = new URLSearchParams();
  if (filter.category) params.set("category", filter.category);
  if (filter.keyword) params.set("q", filter.keyword);
  if (filter.duration !== undefined) params.set("duration", String(filter.duration));
  if (filter.maxPoint !== undefined && filter.maxPoint < POINT_LIMIT)
    params.set("maxPoint", String(filter.maxPoint));
  if (sort !== DEFAULT_SORT) params.set("sort", sort);
  return params.toString();
}
