"use client";

import { useEffect, useRef, useState } from "react";

/** 같은 페이지의 스토리는 별도 기록 한 단계로 열고, 뒤로·앞으로와 함께 표시한다. */
export function useStoryHistory<T>() {
  const [story, setStory] = useState<T | null>(null);
  const token = useRef<string | null>(null);
  const current = useRef<T | null>(null);
  const closing = useRef(false);
  const epoch = useRef(0);

  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const entry = event.state?.morakStory;
      const next = token.current && entry?.token === token.current ? (entry.story as T) : null;
      epoch.current += 1;
      current.current = next;
      closing.current = false;
      setStory(next);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const open = (value: T) => {
    if (current.current !== null || closing.current) return;
    token.current = crypto.randomUUID();
    epoch.current += 1;
    current.current = value;
    window.history.pushState(
      { ...window.history.state, morakStory: { token: token.current, story: value } },
      "",
    );
    setStory(value);
  };
  const close = () => {
    if (current.current === null || closing.current) return;
    closing.current = true;
    epoch.current += 1;
    current.current = null;
    setStory(null);
    if (window.history.state?.morakStory?.token === token.current) window.history.back();
    else closing.current = false;
  };
  const finish = () => {
    if (window.history.state?.morakStory?.token === token.current) {
      const state = { ...window.history.state };
      delete state.morakStory;
      window.history.replaceState(state, "");
    }
    current.current = null;
    setStory(null);
  };
  return { story, storyRef: current, epoch, open, close, finish };
}
