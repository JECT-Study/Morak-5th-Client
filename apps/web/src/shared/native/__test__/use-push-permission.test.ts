import { toPushPermission } from "@morak/bridge";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * 웹 테스트는 DOM 없이(node) 돈다. 훅을 함수로 바로 부르려고 React 훅을 최소 구현으로 바꾼다.
 * - useEffect: 그릴 때마다 바로 실행(의존성 무시)
 * - useRef: 그린 순서대로 같은 객체를 돌려준다
 * - useSyncExternalStore: 현재 스냅샷
 */
const hookState = vi.hoisted(() => ({
  refs: [] as { current: unknown }[],
  refIndex: 0,
  supported: true,
}));

vi.mock("react", () => ({
  useEffect: (effect: () => void) => effect(),
  useRef: (initial: unknown) => {
    hookState.refs[hookState.refIndex] ??= { current: initial };
    return hookState.refs[hookState.refIndex++];
  },
  useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => unknown) => getSnapshot(),
}));
vi.mock("../use-app-feature", () => ({ useAppFeature: () => hookState.supported }));
vi.mock("../register-push-token", () => ({
  registerPushToken: vi.fn(() => Promise.resolve("granted")),
}));

type HookModule = typeof import("../use-push-permission");
type RegisterModule = typeof import("../register-push-token");

let posted: { type: string }[];
let hook: HookModule;
let register: RegisterModule["registerPushToken"];

beforeEach(async () => {
  // 권한 저장소가 모듈 상태라 테스트마다 새로 불러온다.
  vi.resetModules();
  hookState.refs = [];
  hookState.supported = true;
  posted = [];
  vi.stubGlobal("window", {
    ReactNativeWebView: { postMessage: (raw: string) => posted.push(JSON.parse(raw)) },
  });
  hook = await import("../use-push-permission");
  register = (await import("../register-push-token")).registerPushToken;
  vi.mocked(register).mockClear();
});

const render = () => {
  hookState.refIndex = 0;
  return hook.usePushPermission();
};

const receive = (status: string) =>
  window.__onAppMessage?.(JSON.stringify({ type: "PUSH_PERMISSION", status }));

describe("usePushPermission", () => {
  it("권한 기능이 없으면(브라우저·예전 앱) 묻지 않고 안내도 보이지 않는다", () => {
    hookState.supported = false;
    receive("denied");
    expect(render().off).toBe(false);
    expect(posted).toEqual([]);
  });

  it("앱에 권한을 묻고, 답이 오기 전에는 안내를 보이지 않는다", () => {
    expect(render().off).toBe(false);
    expect(posted).toContainEqual({ type: "GET_PUSH_PERMISSION" });
  });

  it("아직 묻지 않았으면(undetermined) 목록을 그대로 보인다", () => {
    receive("undetermined");
    expect(render().off).toBe(false);
  });

  it("거부(denied)면 안내를 보이고 알림켜기는 기기 설정을 연다", () => {
    receive("denied");
    const { off, turnOn } = render();
    expect(off).toBe(true);
    turnOn();
    expect(posted).toContainEqual({ type: "OPEN_NOTIFICATION_SETTINGS" });
  });

  it("모르는 권한 값은 무시한다", () => {
    receive("denied");
    receive("provisional");
    expect(render().off).toBe(true);
  });

  it("설정에서 켜고 돌아와 거부 → 허용이 되면 토큰을 한 번만 조용히 등록한다", () => {
    receive("denied");
    render();
    receive("granted");
    render();
    render();
    expect(register).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledWith({ prompt: false });
  });

  it("Android 13+에서 한 번 거부한 사용자도 안내를 보고, 설정에서 켜면 토큰을 등록한다", () => {
    // 앱은 status "denied"(canAskAgain true)를 toPushPermission으로 denied로 보낸다.
    receive(toPushPermission("denied"));
    expect(render().off).toBe(true);
    receive(toPushPermission("granted"));
    expect(render().off).toBe(false);
    expect(register).toHaveBeenCalledWith({ prompt: false });
  });

  it("미결정 → 허용은 로그인 때 등록(PushTokenSync)이 맡아 여기서 다시 등록하지 않는다", () => {
    receive("undetermined");
    render();
    receive("granted");
    render();
    expect(register).not.toHaveBeenCalled();
  });
});
