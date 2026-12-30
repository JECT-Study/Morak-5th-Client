import { useSyncExternalStore } from "react";

import { isDaytime } from "./daylight";

/** 열 때와, 열어 둔 동안 1분마다 확인한다. 서버 렌더링에서는 낮으로 그린다. */
const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
};

export const useDaylight = () =>
  useSyncExternalStore(
    subscribe,
    () => isDaytime(new Date()),
    () => true,
  );
