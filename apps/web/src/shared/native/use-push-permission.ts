"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import {
  askPushPermission,
  getPushPermission,
  isPushOff,
  isTurnedOnInSettings,
  openNotificationSettings,
  subscribePushPermission,
} from "./push-permission";
import { registerPushToken } from "./register-push-token";
import { useAppFeature } from "./use-app-feature";

/**
 * 앱의 기기 알림 권한이 거부돼 있는지와, 켜러 가는 동작(기기 설정 열기).
 * 브라우저·권한 브릿지를 모르는 예전 앱·아직 답이 없을 때·아직 묻지 않았을 때는 꺼짐으로 보지 않는다.
 * 설정에서 켜고 돌아와 거부 → 허용으로 바뀌면 토큰을 조용히 등록한다(거부 상태라 등록되지 않았다).
 */
export function usePushPermission() {
  const supported = useAppFeature("pushPermission");
  const permission = useSyncExternalStore(subscribePushPermission, getPushPermission, () => null);

  useEffect(() => {
    if (supported) askPushPermission();
  }, [supported]);

  const previous = useRef(permission);
  useEffect(() => {
    if (isTurnedOnInSettings(previous.current, permission)) {
      void registerPushToken({ prompt: false });
    }
    previous.current = permission;
  }, [permission]);

  return { off: supported && isPushOff(permission), turnOn: openNotificationSettings };
}
