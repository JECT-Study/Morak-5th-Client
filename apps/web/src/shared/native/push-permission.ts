import type { PushPermission } from "@morak/bridge";

import { onAppMessage, sendToApp } from "./bridge";

/**
 * 앱이 마지막으로 알려준 기기 알림 권한. 브라우저이거나 아직 답이 없으면 null.
 * 앱은 GET_PUSH_PERMISSION에 답할 때와 앞으로 다시 올 때(기기 설정에서 돌아온 경우 등) 보낸다.
 */
let permission: PushPermission | null = null;
const listeners = new Set<() => void>();

export const getPushPermission = () => permission;

/** 권한 상태가 바뀔 때 알림을 받는다. useSyncExternalStore용. */
export const subscribePushPermission = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** 앱에 현재 권한 상태를 묻는다. 답은 subscribePushPermission으로 받는다. */
export const askPushPermission = () => sendToApp({ type: "GET_PUSH_PERMISSION" });

/** 기기 설정의 이 앱 화면(알림 설정)을 연다. */
export const openNotificationSettings = () => sendToApp({ type: "OPEN_NOTIFICATION_SETTINGS" });

if (typeof window !== "undefined") {
  onAppMessage((message) => {
    if (message.type !== "PUSH_PERMISSION" || message.status === permission) return;
    permission = message.status;
    listeners.forEach((listener) => listener());
  });
}
