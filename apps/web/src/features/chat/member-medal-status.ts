import type { MedalItem } from "@/features/records/types";

/** 타인 응답은 종류별 최고 레벨만 포함하므로 낮은 레벨은 추정하지 않는다. */
export function medalStatus(
  medal: { code: string; level: number },
  category: string,
  earned: MedalItem[],
) {
  if (earned.some((item) => item.code === medal.code)) return "earned";
  const highest = earned.find((item) => item.category === category);
  return highest && medal.level < highest.level ? "unknown" : "locked";
}
