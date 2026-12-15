import { beforeAll, describe, expect, it, vi } from "vitest";

type PushPermissionModule = typeof import("../push-permission");

const posted: string[] = [];
let store: PushPermissionModule;

beforeAll(async () => {
  // 앱 WebView처럼 보이게 한 뒤 모듈을 불러와 앱 메시지 수신기를 붙인다.
  vi.stubGlobal("window", {
    ReactNativeWebView: { postMessage: (raw: string) => posted.push(raw) },
  });
  store = await import("../push-permission");
});

const receive = (message: object) => window.__onAppMessage?.(JSON.stringify(message));

describe("push-permission", () => {
  it("앱에 권한 상태를 묻고 설정 열기를 보낸다", () => {
    store.askPushPermission();
    store.openNotificationSettings();
    expect(posted.map((raw) => JSON.parse(raw))).toEqual([
      { type: "GET_PUSH_PERMISSION" },
      { type: "OPEN_NOTIFICATION_SETTINGS" },
    ]);
  });

  it("앱이 알려준 마지막 권한 상태를 보관하고 바뀔 때만 알린다", () => {
    const listener = vi.fn();
    const unsubscribe = store.subscribePushPermission(listener);
    expect(store.getPushPermission()).toBeNull();

    receive({ type: "PUSH_PERMISSION", status: "denied" });
    receive({ type: "PUSH_PERMISSION", status: "denied" });
    expect(store.getPushPermission()).toBe("denied");
    expect(listener).toHaveBeenCalledTimes(1);

    receive({ type: "PUSH_PERMISSION", status: "granted" });
    expect(store.getPushPermission()).toBe("granted");
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });
});
