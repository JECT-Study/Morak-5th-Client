import { useSyncExternalStore } from "react";

import { todayKst } from "@/shared/lib/date";

import type { MyChallengeCardData } from "./types";

/**
 * 오늘의 인증 배너 문구. 인증 집계가 있는 진행 중 챌린지 중 오늘 아직 제출하지 않은 것만 센다.
 * 남은 게 없으면 null(배너를 숨긴다). 하나면 시안처럼 챌린지 이름을 앞에 붙인다.
 */
export const todayCertificationMessage = (challenges: MyChallengeCardData[]): string | null => {
  const remaining = challenges.filter(
    (c) => c.phase === "IN_PROGRESS" && c.todayCertifications && c.myTodayStatus === null,
  );
  if (remaining.length === 0) return null;
  if (remaining.length === 1) return `${remaining[0].title} 인증 1개 남아있어요!`;
  return `인증 ${remaining.length}개 남아있어요!`;
};

/** 닫은 날짜(KST). 같은 날에는 다시 띄우지 않고, 다음 날 다시 보인다. */
const KEY = "morak:today-certification-banner-closed";
const listeners = new Set<() => void>();
/** 저장소를 못 쓸 때(사생활 보호 모드 등) 이번 실행에서만 기억한다. */
let memoryClosedDate: string | null = null;

const readClosedDate = () => {
  try {
    return localStorage.getItem(KEY) ?? memoryClosedDate;
  } catch {
    return memoryClosedDate;
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** 오늘 배너를 닫았는지와 닫기 함수. 서버 렌더링에서는 닫지 않은 것으로 본다. */
export const useTodayCertificationBannerClosed = () => {
  const closedDate = useSyncExternalStore(subscribe, readClosedDate, () => null);
  const close = () => {
    memoryClosedDate = todayKst();
    try {
      localStorage.setItem(KEY, todayKst());
    } catch {
      // 저장하지 못하면 memoryClosedDate로 이번 실행에서만 닫힌다.
    }
    listeners.forEach((listener) => listener());
  };
  return { closed: closedDate === todayKst(), close };
};
