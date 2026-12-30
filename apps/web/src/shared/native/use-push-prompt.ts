"use client";

import { useEffect, useSyncExternalStore } from "react";

import { markPushNoticeSeen, usePushNoticeSeen } from "./push-notice";
import { askPushPermission, getPushPermission, subscribePushPermission } from "./push-permission";
import { registerPushToken } from "./register-push-token";
import { useAppFeature } from "./use-app-feature";

/**
 * OS 권한 창보다 먼저 보여 줄 안내(PushPromptDialog)가 필요한지와 두 버튼의 동작.
 * 기기 권한을 아직 묻지 않았고(undetermined) 이 기기에서 안내에 답한 적이 없을 때만 필요하다.
 * 브라우저·권한 브릿지를 모르는 예전 앱에서는 항상 필요 없다.
 */
export function usePushPrompt() {
  const supported = useAppFeature("pushPermission");
  const permission = useSyncExternalStore(subscribePushPermission, getPushPermission, () => null);
  const seen = usePushNoticeSeen("prompt");

  useEffect(() => {
    if (supported) askPushPermission();
  }, [supported]);

  return {
    needed: supported && permission === "undetermined" && !seen,
    later: () => markPushNoticeSeen("prompt"),
    /** 이때 처음 OS 권한 창을 띄운다. 답한 결과를 다른 화면(알림함·설정)도 알도록 권한을 다시 묻는다. */
    allow: async () => {
      markPushNoticeSeen("prompt");
      await registerPushToken({ prompt: true });
      askPushPermission();
    },
  };
}
