import { toPushPermission } from "@morak/bridge";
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

/** 앱이 expo-notifications 권한 응답(status)을 브리지 값으로 바꾸는 규칙 */
describe("toPushPermission", () => {
  it("허용과 아직 묻지 않음은 그대로 둔다", () => {
    expect(toPushPermission("granted")).toBe("granted");
    expect(toPushPermission("undetermined")).toBe("undetermined");
  });

  it("Android 13+에서 팝업을 한 번 거부한 경우(status denied, canAskAgain true)도 거부로 본다", () => {
    // canAskAgain은 보지 않는다. status만으로 denied가 되어 알림 꺼짐 안내와 설정 후 재등록이 동작한다.
    expect(toPushPermission("denied")).toBe("denied");
  });

  it("모르는 값은 켜져 있다고 볼 수 없어 거부로 본다", () => {
    expect(toPushPermission("provisional")).toBe("denied");
  });
});
