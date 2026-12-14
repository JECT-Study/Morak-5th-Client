import { useEffect, useRef } from "react";

/**
 * 목록 끝 센티널이 화면에 보이면 onReach를 부른다(무한 스크롤).
 * 불러온 뒤에도 센티널이 보이면(목록이 화면을 못 채우면) 다시 부르도록, deps가 바뀔 때마다 새로 관찰한다.
 * IntersectionObserver는 관찰을 시작할 때 현재 상태로 한 번 알려 준다.
 */
export const useInfiniteSentinel = <T extends HTMLElement>(
  enabled: boolean,
  onReach: () => void,
  deps: readonly unknown[] = [],
) => {
  const ref = useRef<T>(null);
  const onReachRef = useRef(onReach);
  useEffect(() => {
    onReachRef.current = onReach;
  });

  useEffect(() => {
    const target = ref.current;
    if (!enabled || !target) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onReachRef.current();
      },
      { rootMargin: "200px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);

  return ref;
};
