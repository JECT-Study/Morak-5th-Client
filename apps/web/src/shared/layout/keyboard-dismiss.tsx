"use client";

import { useEffect } from "react";

/** 손가락이 이만큼(px) 넘게 움직이면 누르기가 아니라 스크롤로 본다. */
const TAP_SLOP = 10;
/** 누르기 뒤에 오는 click이 처리될 때까지 기다리는 시간. 먼저 내리면 화면이 움직여 click이 빗나간다. */
const DISMISS_DELAY_MS = 50;

const FIELD = "input, textarea";
/**
 * 눌러도 여기서 키보드를 내리지 않는 것. 버튼·링크는 브라우저가 누를 때 포커스를 옮기고,
 * 입력창과 라벨은 포커스를 이어받는다. 채팅 입력바처럼 키보드를 남길 영역은 data-keep-keyboard를 붙인다.
 */
const KEEP = [
  "a[href]",
  "button:enabled",
  "input:enabled",
  "textarea:enabled",
  "select:enabled",
  "label",
  "[data-keep-keyboard]",
].join();

/**
 * 입력 중에 바깥 바탕을 누르면 입력창 포커스를 풀어 키보드를 내린다.
 * iOS WebView는 누를 수 없는 바탕을 눌러도 mousedown이 오지 않아 포커스가 남는다. 터치 이벤트는 오므로 그것으로 판단한다.
 * 스크롤·두 손가락 터치로는 내리지 않는다.
 */
export function watchKeyboardDismiss(doc: Document) {
  let tap: { field: HTMLElement; x: number; y: number } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const cancel = () => {
    tap = null;
  };

  const onStart = (event: TouchEvent) => {
    cancel();
    const field = doc.activeElement as HTMLElement | null;
    if (event.touches.length !== 1 || !field?.matches(FIELD)) return;
    if ((event.target as Element).closest(KEEP)) return;
    tap = { field, x: event.touches[0].clientX, y: event.touches[0].clientY };
  };

  const onMove = (event: TouchEvent) => {
    if (!tap) return;
    const { clientX, clientY } = event.touches[0];
    if (Math.hypot(clientX - tap.x, clientY - tap.y) > TAP_SLOP) cancel();
  };

  const onEnd = () => {
    if (!tap) return;
    const { field } = tap;
    cancel();
    clearTimeout(timer);
    timer = setTimeout(() => {
      // 그사이 다른 입력창으로 옮겨 갔으면 그대로 둔다.
      if (doc.activeElement === field) field.blur();
    }, DISMISS_DELAY_MS);
  };

  // 시트·팝업이 이벤트 전파를 막아도 받도록 캡처 단계에서 듣는다.
  const options = { capture: true, passive: true };
  doc.addEventListener("touchstart", onStart, options);
  doc.addEventListener("touchmove", onMove, options);
  doc.addEventListener("touchend", onEnd, options);
  doc.addEventListener("touchcancel", cancel, options);
  return () => {
    clearTimeout(timer);
    doc.removeEventListener("touchstart", onStart, options);
    doc.removeEventListener("touchmove", onMove, options);
    doc.removeEventListener("touchend", onEnd, options);
    doc.removeEventListener("touchcancel", cancel, options);
  };
}

/** 모든 화면의 입력창에 한 번에 적용한다(Providers). */
export default function KeyboardDismiss() {
  useEffect(() => watchKeyboardDismiss(document), []);
  return null;
}
