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

const PERMISSIONS: ReadonlySet<unknown> = new Set<PushPermission>([
  "granted",
  "denied",
  "undetermined",
]);

/** 앱이 보낸 값이 아는 권한 상태인지. 모르는 값(예: 더 새 앱의 상태)은 무시한다. */
const isPushPermission = (value: unknown): value is PushPermission => PERMISSIONS.has(value);

/**
 * 알림 꺼짐 안내를 보일지. 명시적으로 거부(denied)한 경우만이다.
 * 아직 묻지 않았거나(undetermined) 상태를 모르면 서버에 쌓인 알림 목록을 그대로 보인다.
 */
export const isPushOff = (permission: PushPermission | null) => permission === "denied";

/** 거부 → 허용으로 바뀌었는지. 기기 설정에서 켜고 돌아온 경우라 토큰을 다시 등록한다. */
export const isTurnedOnInSettings = (
  previous: PushPermission | null,
  next: PushPermission | null,
) => previous === "denied" && next === "granted";

if (typeof window !== "undefined") {
  onAppMessage((message) => {
    if (message.type !== "PUSH_PERMISSION") return;
    if (!isPushPermission(message.status) || message.status === permission) return;
    permission = message.status;
    listeners.forEach((listener) => listener());
  });
}
