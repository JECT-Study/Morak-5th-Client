import { useSyncExternalStore } from "react";

/**
 * 이 기기에서 이미 답한 푸시 안내.
 * - prompt: 권한을 묻기 전 안내. 안내가 생기기 전에 OS 권한 창을 띄웠던 기기도 같은 키라 다시 묻지 않는다.
 * - denied: 기기 알림 꺼짐 안내
 */
const KEYS = {
  prompt: "morak:push-permission-prompted",
  denied: "morak:push-denied-notice-seen",
} as const;

export type PushNotice = keyof typeof KEYS;

/** 저장소를 못 쓰는 환경에서도 앱을 켜 둔 동안에는 다시 뜨지 않게 메모리에도 기억한다. */
const seen = new Set<PushNotice>();
const listeners = new Set<() => void>();

export const hasSeenPushNotice = (notice: PushNotice) => {
  if (seen.has(notice)) return true;
  try {
    return localStorage.getItem(KEYS[notice]) === "1";
  } catch {
    return false;
  }
};

/** 앱을 켠 뒤(이번 실행에서) 답했는지 */
export const isPushNoticeJustAnswered = (notice: PushNotice) => seen.has(notice);

export const markPushNoticeSeen = (notice: PushNotice) => {
  seen.add(notice);
  try {
    localStorage.setItem(KEYS[notice], "1");
  } catch {
    // 저장하지 못하면 다음 실행 때 한 번 더 안내한다.
  }
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** 안내에 이미 답했는지. 서버에서는 알 수 없어 답한 것으로 보고 띄우지 않는다. */
export const usePushNoticeSeen = (notice: PushNotice) =>
  useSyncExternalStore(
    subscribe,
    () => hasSeenPushNotice(notice),
    () => true,
  );
