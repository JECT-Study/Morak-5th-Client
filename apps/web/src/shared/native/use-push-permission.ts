"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import {
  askPushPermission,
  getPushPermission,
  openNotificationSettings,
  subscribePushPermission,
} from "./push-permission";
import { registerPushToken } from "./register-push-token";
import { useAppFeature } from "./use-app-feature";

/**
 * 앱의 기기 알림 권한이 꺼져 있는지와, 켜러 가는 동작.
 * 브라우저·권한 브릿지를 모르는 예전 앱·아직 답이 없을 때는 꺼짐으로 보지 않는다(화면을 바꾸지 않는다).
 * - turnOn: 거부(denied)면 기기 설정을 열고, 다시 물을 수 있으면(undetermined) 권한 팝업을 띄워 토큰을 등록한다.
 * - 설정에서 켜고 돌아와 허용으로 바뀌면 토큰을 조용히 등록한다(로그인 때 권한이 없어 등록되지 않았다).
 */
export function usePushPermission() {
  const supported = useAppFeature("pushPermission");
  const permission = useSyncExternalStore(subscribePushPermission, getPushPermission, () => null);

  useEffect(() => {
    if (supported) askPushPermission();
  }, [supported]);

  const previous = useRef(permission);
  useEffect(() => {
    if (permission === "granted" && previous.current !== null && previous.current !== "granted") {
      void registerPushToken({ prompt: false });
    }
    previous.current = permission;
  }, [permission]);

  const turnOn = () => {
    if (permission === "denied") {
      openNotificationSettings();
      return;
    }
    void registerPushToken({ prompt: true }).then(() => askPushPermission());
  };

  return { off: supported && permission !== null && permission !== "granted", turnOn };
}
