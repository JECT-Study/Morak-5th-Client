import { useSyncExternalStore } from "react";

const subscribe = (onTick: () => void) => {
  const timer = setInterval(onTick, 1_000);
  return () => clearInterval(timer);
};

/**
 * 지금 시각에서 계산한 값. 시간이 흘러 값이 바뀔 때만 다시 그린다(예: 남은 분, 오늘 날짜).
 * read는 숫자·문자열처럼 값으로 비교되는 것을 돌려줘야 한다.
 */
export const useClockValue = <T extends string | number>(read: (now: Date) => T): T => {
  const getSnapshot = () => read(new Date());
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
};
