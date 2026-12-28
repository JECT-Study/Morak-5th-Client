"use client";

import { useQueryClient } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { cn } from "@/shared/lib/utils";
import { Spinner } from "@/shared/ui/spinner";

import {
  canPullToRefresh,
  isRefreshTarget,
  judgePull,
  PULL_THRESHOLD,
  pullDistance,
} from "./pull-gesture";

/** 응답 없이 멈춘 요청(네트워크 전환 등)이 있어도 표시를 치우는 시간. 요청 자체는 계속된다. */
const REFRESH_TIMEOUT_MS = 10_000;

const FIELD = "input, textarea, select, [contenteditable='true']";
const OPEN_LAYER = ["dialog", "alertdialog", "menu"]
  .map((role) => `[role="${role}"][data-state="open"]`)
  .join();

/** 이 터치로 당기기를 시작해도 되는지. 화면이 맨 위이고, 열린 시트·모달과 입력 중인 칸이 없어야 한다. */
const canStart = (event: TouchEvent) => {
  if (event.touches.length !== 1 || window.scrollY > 0) return false;
  if (!(event.target instanceof Element) || event.target.closest(FIELD)) return false;
  if (document.activeElement?.matches(FIELD)) return false;
  // 떠난 화면은 Activity로 숨겨진 채 남으므로 실제로 보이는 것만 센다.
  for (const layer of document.querySelectorAll(OPEN_LAYER)) {
    if (layer.getClientRects().length > 0) return false;
  }
  // 안쪽 세로 스크롤 영역이 내려가 있으면 그 영역을 올리는 중이다.
  for (let node: Element | null = event.target; node; node = node.parentElement) {
    if (node !== document.documentElement && node.scrollTop > 0) return false;
  }
  return true;
};

/**
 * 화면 맨 위에서 아래로 당겼다 놓으면 그 화면의 데이터를 다시 받는다(목록·조회 화면만, pull-gesture.ts).
 * 화면 데이터는 모두 TanStack Query로 받으므로 지금 쓰이는(active) 쿼리만 다시 받는다. 서버에서 그린 데이터가
 * 없어 router.refresh는 필요 없고, 페이지를 다시 열지 않아 탭·검색어 같은 화면 상태가 남는다.
 * 앱 WebView는 네이티브 당겨서 새로고침을 쓰지 않으므로 앱에서도 이것이 동작한다.
 */
export default function PullToRefresh() {
  const pathname = usePathname();
  if (!canPullToRefresh(pathname)) return null;
  // 화면을 옮기면 당기던 상태와 표시를 버린다.
  return <PullArea key={pathname} />;
}

function PullArea() {
  const queryClient = useQueryClient();
  const [distance, setDistance] = useState(0);
  const [phase, setPhase] = useState<"idle" | "pulling" | "refreshing">("idle");

  // 모바일 브라우저 자체의 당겨서 새로고침이 함께 실행되지 않게 끈다.
  useEffect(() => {
    const { style } = document.documentElement;
    style.overscrollBehaviorY = "none";
    return () => {
      style.overscrollBehaviorY = "";
    };
  }, []);

  useEffect(() => {
    let start: { x: number; y: number } | null = null;
    let pulling = false;
    let refreshing = false;
    let pulled = 0;

    const reset = () => {
      start = null;
      pulling = false;
      pulled = 0;
    };

    const cancel = () => {
      if (pulling) {
        setDistance(0);
        setPhase("idle");
      }
      reset();
    };

    const refresh = async () => {
      refreshing = true;
      setDistance(PULL_THRESHOLD);
      setPhase("refreshing");
      // 요청이 실패해도 reject되지 않는다. 에러는 각 화면이 표시한다.
      await Promise.race([
        queryClient.refetchQueries({ type: "active", predicate: isRefreshTarget }),
        new Promise((resolve) => setTimeout(resolve, REFRESH_TIMEOUT_MS)),
      ]);
      refreshing = false;
      setDistance(0);
      setPhase("idle");
    };

    const onStart = (event: TouchEvent) => {
      cancel();
      if (refreshing || !canStart(event)) return;
      start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    };

    const onMove = (event: TouchEvent) => {
      if (!start) return;
      const dx = event.touches[0].clientX - start.x;
      const dy = event.touches[0].clientY - start.y;
      if (!pulling) {
        const judged = judgePull(dx, dy);
        if (judged === "ignore") start = null;
        if (judged !== "pull") return;
        pulling = true;
        setPhase("pulling");
      }
      // 당기는 동안 브라우저가 스크롤이나 자체 새로고침을 시작하지 않게 한다.
      if (event.cancelable) event.preventDefault();
      pulled = pullDistance(dy);
      setDistance(pulled);
    };

    const onEnd = () => {
      if (pulling && pulled >= PULL_THRESHOLD) {
        reset();
        void refresh();
      } else cancel();
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", cancel);
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", cancel);
    };
  }, [queryClient]);

  const progress = Math.min(1, distance / PULL_THRESHOLD);

  return (
    <div
      data-slot="pull-to-refresh"
      data-phase={phase}
      aria-hidden={phase !== "refreshing"}
      className="pointer-events-none fixed inset-x-0 top-[calc(var(--safe-area-top)+48px)] z-30 flex justify-center"
    >
      <div
        className={cn(
          "bg-surface-primary shadow-raised rounded-max flex size-10 items-center justify-center",
          phase !== "pulling" && "motion-safe:transition-[translate,opacity]",
        )}
        style={{ translate: `0 ${distance - 48}px`, opacity: progress }}
      >
        <span className="flex" style={{ rotate: `${progress * 270}deg` }}>
          <Spinner
            size={24}
            label="새로고침하는 중"
            className={phase === "refreshing" ? undefined : "animate-none"}
          />
        </span>
      </div>
    </div>
  );
}
