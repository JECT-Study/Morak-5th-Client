"use client";

import { useLayoutEffect, useRef, useState } from "react";

/**
 * 만들기 화면에 링크로 새로 들어왔는지. 단계 기록(?step=)이 없으면 새로 들어온 것이다.
 * 만들기 화면은 첫 effect에서 ?step=1을 쌓으므로(use-step-history), 화면에 머무는 동안에는 늘 ?step이 있다.
 */
export const isNewEntry = (search: string) => !new URLSearchParams(search).has("step");

/**
 * 만들기 화면에 다시 들어올 때마다 바뀌는 key. 폼에 key로 주면 빈 상태 1단계부터 새로 그린다.
 *
 * cacheComponents에서는 떠난 화면이 <Activity hidden>으로 남아 state(입력값·개설 결과)가 그대로 보존되고,
 * 다시 들어오면 effect만 다시 돈다. 그래서 챌린지를 만든 뒤 다시 만들기에 들어가면 이전 "생성 완료" 팝업이 떴다.
 * - 처음 그릴 때는 그대로 둔다.
 * - 개발 모드 StrictMode의 effect 재실행은 이미 ?step=1이 쌓인 뒤라 새로 그리지 않는다.
 * - 화면에 그려지기 전(layout effect)에 바꿔 이전 상태가 한 프레임도 보이지 않게 한다.
 */
export function useEntryKey() {
  const [key, setKey] = useState(0);
  const mounted = useRef(false);
  useLayoutEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    // 다시 들어온 걸 주소로만 알 수 있어 effect에서 바꾼다. 화면에 그리기 전에 한 번만 다시 그린다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isNewEntry(window.location.search)) setKey((value) => value + 1);
  }, []);
  return key;
}
