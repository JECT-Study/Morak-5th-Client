import { beforeEach, describe, expect, it, vi } from "vitest";

/** 웹 테스트는 DOM 없이(node) 돈다. use-push-permission.test.ts처럼 React 훅을 최소 구현으로 바꾼다. */
const state = vi.hoisted(() => ({ supported: true }));

vi.mock("react", () => ({
  useEffect: (effect: () => void) => effect(),
  useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => unknown) => getSnapshot(),
}));
vi.mock("../use-app-feature", () => ({ useAppFeature: () => state.supported }));
vi.mock("@/shared/api/client", () => ({ request: vi.fn(() => Promise.resolve()) }));

const KEY = "morak:push-permission-prompted";

let posted: { type: string; id?: string; prompt?: boolean }[];
let stored: Map<string, string>;
let hook: typeof import("../use-push-prompt");

const load = async () => {
  vi.resetModules();
  hook = await import("../use-push-prompt");
};

beforeEach(async () => {
  state.supported = true;
  posted = [];
  stored = new Map();
  vi.stubGlobal("window", {
    ReactNativeWebView: { postMessage: (raw: string) => posted.push(JSON.parse(raw)) },
  });
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  });
  await load();
});

const send = (message: object) => window.__onAppMessage?.(JSON.stringify(message));
const receive = (status: string) => send({ type: "PUSH_PERMISSION", status });
const tokenRequests = () => posted.filter(({ type }) => type === "REQUEST_PUSH_TOKEN");

describe("usePushPrompt", () => {
  it("브라우저·예전 앱에서는 묻지도 띄우지도 않는다", () => {
    state.supported = false;
    receive("undetermined");
    expect(hook.usePushPrompt().needed).toBe(false);
    expect(posted).toEqual([]);
  });

  it("앱이 아직 묻지 않았다고 답한 뒤에만 띄우고, 그때까지 권한 창을 부르지 않는다", () => {
    expect(hook.usePushPrompt().needed).toBe(false);
    expect(posted).toEqual([{ type: "GET_PUSH_PERMISSION" }]);
    receive("undetermined");
    expect(hook.usePushPrompt().needed).toBe(true);
    expect(tokenRequests()).toEqual([]);
  });

  it.each(["granted", "denied"])("이미 답한 권한(%s)이면 띄우지 않는다", (status) => {
    receive(status);
    expect(hook.usePushPrompt().needed).toBe(false);
  });

  it("나중에는 권한 창 없이 닫고, 앱을 다시 켜도 띄우지 않는다", async () => {
    receive("undetermined");
    hook.usePushPrompt().later();
    expect(hook.usePushPrompt().needed).toBe(false);
    expect(tokenRequests()).toEqual([]);

    await load();
    receive("undetermined");
    expect(hook.usePushPrompt().needed).toBe(false);
  });

  it("알림받기를 누르면 prompt=true로 요청하고, 답이 오면 권한을 다시 묻는다", async () => {
    receive("undetermined");
    const allowed = hook.usePushPrompt().allow();
    expect(hook.usePushPrompt().needed).toBe(false);
    expect(tokenRequests()).toEqual([
      { type: "REQUEST_PUSH_TOKEN", id: expect.any(String), prompt: true },
    ]);

    const { id } = tokenRequests()[0];
    posted.length = 0;
    send({ type: "PUSH_TOKEN", id, status: "denied", token: null });
    await allowed;
    expect(posted).toEqual([{ type: "GET_PUSH_PERMISSION" }]);
  });

  it("이전 버전에서 권한 창을 본 기기에는 띄우지 않는다", () => {
    stored.set(KEY, "1");
    receive("undetermined");
    expect(hook.usePushPrompt().needed).toBe(false);
  });

  it("저장소를 못 써도 앱을 켜 둔 동안에는 다시 띄우지 않는다", () => {
    vi.stubGlobal("localStorage", undefined);
    receive("undetermined");
    expect(hook.usePushPrompt().needed).toBe(true);
    hook.usePushPrompt().later();
    expect(hook.usePushPrompt().needed).toBe(false);
  });
});
