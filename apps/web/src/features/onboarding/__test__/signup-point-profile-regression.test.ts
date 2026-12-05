import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  updateProfile: vi.fn(),
  completeOnboarding: vi.fn(),
  setQueryData: vi.fn(),
  invalidateQueries: vi.fn(),
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({
    setQueryData: mocks.setQueryData,
    invalidateQueries: mocks.invalidateQueries,
  }),
  useMutation: (options: {
    mutationFn: (input: unknown) => Promise<unknown>;
    onSuccess: (value: unknown) => unknown;
  }) => ({
    mutate: async (input: unknown) => {
      const value = await options.mutationFn(input);
      await options.onSuccess(value);
    },
    isPending: false,
    isError: false,
    isSuccess: false,
    error: null,
  }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/features/auth/onboarding-api", () => ({
  updateProfile: mocks.updateProfile,
  completeOnboarding: mocks.completeOnboarding,
  checkNickname: vi.fn(),
}));

import { useUpdateProfile } from "@/features/profile/use-update-profile";
import type { OnboardingRequest } from "@/features/auth/types";
import { hasSignupPointNotice } from "../signup-point-notice";
import { useCompleteOnboarding } from "../use-onboarding-mutations";

describe("프로필 저장과 가입 안내", () => {
  const values = new Map<string, string>();
  const profile: OnboardingRequest = {
    nickname: "Test",
    bio: null,
    profileLinkUrl: null,
    interests: ["STUDY"],
  };
  beforeEach(() => {
    values.clear();
    vi.clearAllMocks();
    vi.stubGlobal("localStorage", {
      setItem: (key: string, value: string) => values.set(key, value),
      getItem: (key: string) => values.get(key) ?? null,
      removeItem: (key: string) => values.delete(key),
    });
    vi.stubGlobal("window", { dispatchEvent: () => true });
    mocks.updateProfile.mockResolvedValue({ userId: 1, onboarded: true });
    mocks.completeOnboarding.mockResolvedValue({ userId: 1, onboarded: true });
  });

  it("마이페이지 PATCH 성공 후 홈의 해당 계정에 가입 안내를 예약하지 않는다", async () => {
    const update = useUpdateProfile({ userId: 1, onNicknameTaken: vi.fn() });
    await update.save(profile);
    expect(mocks.updateProfile).toHaveBeenCalledWith(profile);
    expect(hasSignupPointNotice(1)).toBe(false);
  });

  it("온보딩 완료 성공은 해당 계정에만 안내를 예약한다", async () => {
    const onboarding = useCompleteOnboarding({ onNicknameTaken: vi.fn() });
    await onboarding.complete(profile);
    expect(hasSignupPointNotice(1)).toBe(true);
    expect(hasSignupPointNotice(2)).toBe(false);
  });
});
