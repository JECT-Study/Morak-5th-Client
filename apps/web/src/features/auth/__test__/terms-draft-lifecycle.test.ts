import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  agree: vi.fn(),
  logout: vi.fn(),
  unregister: vi.fn(),
  refetch: vi.fn(),
  clear: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ refetchQueries: mocks.refetch, clear: mocks.clear }),
  useMutation: (options: {
    mutationFn: (input: never) => Promise<unknown>;
    onSuccess: () => unknown;
    onError?: (error: unknown) => unknown;
  }) => ({
    mutate: async (input: never) => {
      try {
        await options.mutationFn(input);
        await options.onSuccess();
      } catch (error) {
        await options.onError?.(error);
      }
    },
    isPending: false,
    isSuccess: false,
    isError: false,
  }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock("../onboarding-api", () => ({ agreeToTerms: mocks.agree }));
vi.mock("@/features/settings/settings-api", () => ({ logout: mocks.logout }));
vi.mock("@/shared/native/register-push-token", () => ({ unregisterPushToken: mocks.unregister }));

import { useLogout } from "@/features/settings/use-account";
import { NONE_AGREED, saveTermsDraft, takeTermsDraft } from "../terms-draft";
import { useAgreeTerms } from "../use-agree-terms";

describe("약관 초안 정리", () => {
  const draft = { ...NONE_AGREED, age14OrOlder: true, marketingAgreed: true };
  const values = new Map<string, string>();

  beforeEach(() => {
    values.clear();
    vi.clearAllMocks();
    vi.stubGlobal("sessionStorage", {
      setItem: (key: string, value: string) => values.set(key, value),
      getItem: (key: string) => values.get(key) ?? null,
      removeItem: (key: string) => values.delete(key),
    });
    mocks.agree.mockResolvedValue({});
    mocks.logout.mockResolvedValue({});
    mocks.unregister.mockResolvedValue(undefined);
    mocks.refetch.mockResolvedValue(undefined);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("동의 성공 후 이전 선택이 새 가입에 복원되지 않는다", async () => {
    saveTermsDraft(draft);
    await useAgreeTerms().agree(draft);
    expect(takeTermsDraft()).toBeNull();
    expect(mocks.replace).toHaveBeenCalledWith("/onboarding");
  });

  it("제출 실패 시 초안은 유지된다", async () => {
    saveTermsDraft(draft);
    mocks.agree.mockRejectedValue(new Error("실패"));
    await useAgreeTerms().agree(draft);
    expect(takeTermsDraft()).toEqual(draft);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("로그아웃 성공 후 이전 선택이 새 가입에 복원되지 않는다", async () => {
    saveTermsDraft(draft);
    await useLogout().logout();
    expect(takeTermsDraft()).toBeNull();
    expect(mocks.replace).toHaveBeenCalledWith("/");
  });

  it("저장소가 막혀도 동의와 로그아웃이 진행된다", async () => {
    vi.stubGlobal("sessionStorage", {
      setItem: () => {
        throw new Error("차단");
      },
      getItem: () => {
        throw new Error("차단");
      },
      removeItem: () => {
        throw new Error("차단");
      },
    });
    expect(() => saveTermsDraft(draft)).not.toThrow();
    expect(takeTermsDraft()).toBeNull();
    await useAgreeTerms().agree(draft);
    await useLogout().logout();
    expect(mocks.replace).toHaveBeenCalledWith("/onboarding");
    expect(mocks.replace).toHaveBeenCalledWith("/");
  });
});
