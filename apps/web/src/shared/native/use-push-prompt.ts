"use client";

import { useEffect, useSyncExternalStore } from "react";

import { requestPushToken } from "./push";
import { isPushNoticeJustAnswered, markPushNoticeSeen, usePushNoticeSeen } from "./push-notice";
import {
  askPushPermission,
  canAskPush,
  getPushPermission,
  getPushTokenStatus,
  subscribePushPermission,
} from "./push-permission";
import { registerPushToken } from "./register-push-token";
import { useAppFeature } from "./use-app-feature";
import { usePushPermission } from "./use-push-permission";

/** 토큰 요청에 앱이 답한 결과. "denied"만으로는 물을 수 있는지 몰라서, 아직 답이 없으면 묻지 않고 요청한다. */
function usePushTokenStatus() {
  const supported = useAppFeature("pushPermission");
  const permission = useSyncExternalStore(subscribePushPermission, getPushPermission, () => null);
  const tokenStatus = useSyncExternalStore(subscribePushPermission, getPushTokenStatus, () => null);
  const unknown = supported && permission === "denied" && tokenStatus === null;

  useEffect(() => {
    if (unknown) void requestPushToken({ prompt: false });
  }, [unknown]);

  return tokenStatus;
}

/**
 * OS 권한 창보다 먼저 보여 줄 안내(PushPromptDialog)가 필요한지와 두 버튼의 동작.
 * OS 권한 창을 아직 띄울 수 있고(canAskPush) 이 기기에서 안내에 답한 적이 없을 때만 필요하다.
 * 브라우저·권한 브릿지를 모르는 예전 앱에서는 항상 필요 없다.
 */
export function usePushPrompt() {
  const supported = useAppFeature("pushPermission");
  const permission = useSyncExternalStore(subscribePushPermission, getPushPermission, () => null);
  const tokenStatus = usePushTokenStatus();
  const seen = usePushNoticeSeen("prompt");

  useEffect(() => {
    if (supported) askPushPermission();
  }, [supported]);

  return {
    needed: supported && canAskPush(permission, tokenStatus) && !seen,
    later: () => markPushNoticeSeen("prompt"),
    /** 이때 처음 OS 권한 창을 띄운다. 답한 결과를 다른 화면(알림함·설정)도 알도록 권한을 다시 묻는다. */
    allow: async () => {
      markPushNoticeSeen("prompt");
      await registerPushToken({ prompt: true });
      askPushPermission();
    },
  };
}

/**
 * 기기 알림 꺼짐 안내(PushDeniedDialog)가 필요한지와 두 버튼의 동작. 기기당 한 번만 필요하다.
 * OS 권한 창을 아직 띄울 수 있으면 사전 안내가 먼저다. 사전 안내에 답한 직후 이어서 뜨지 않도록
 * 그 경우는 앱을 다시 켠 뒤부터 안내한다.
 */
export function usePushDeniedNotice() {
  const { off, turnOn } = usePushPermission();
  const tokenStatus = usePushTokenStatus();
  const promptSeen = usePushNoticeSeen("prompt");
  const seen = usePushNoticeSeen("denied");
  const promptDone =
    tokenStatus === "unavailable" ? promptSeen && !isPushNoticeJustAnswered("prompt") : true;

  return {
    needed: off && tokenStatus !== null && promptDone && !seen,
    later: () => markPushNoticeSeen("denied"),
    openSettings: () => {
      markPushNoticeSeen("denied");
      turnOn();
    },
  };
}
