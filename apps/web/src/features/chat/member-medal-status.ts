import type { MedalItem } from "@/features/records/types";

/** 서버는 기준을 충족한 모든 단계를 지급하고 종류별 최고 단계만 반환한다. */
export function medalStatus(medal: { level: number }, category: string, earned: MedalItem[]) {
  const highest = earned.find((item) => item.category === category);
  return highest && medal.level <= highest.level ? "earned" : "locked";
}

export function earnedMedalCount(earned: MedalItem[]) {
  return earned.reduce((sum, medal) => sum + medal.level, 0);
}
