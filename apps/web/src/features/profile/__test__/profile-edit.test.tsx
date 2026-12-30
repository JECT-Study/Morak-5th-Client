import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import type ProfileFields from "@/features/onboarding/components/profile-fields";
import type { Button } from "@/shared/ui/button";
import type LeaveConfirmDialog from "@/shared/ui/leave-confirm-dialog";

import ProfileEdit from "../components/profile-edit";
import type ProfilePhotoEditor from "../components/profile-photo-editor";

const mocks = vi.hoisted(() => ({
  slots: [] as unknown[],
  cursor: 0,
  profile: {} as Record<string, unknown>,
  save: vi.fn(),
  back: vi.fn(),
  replace: vi.fn(),
  dialog: {} as ComponentProps<typeof LeaveConfirmDialog>,
  button: {} as ComponentProps<typeof Button>,
  fields: {} as ComponentProps<typeof ProfileFields>,
  photo: {} as ComponentProps<typeof ProfilePhotoEditor>,
}));

// DOM 없이 다시 그려 보려고 useState 값을 호출 순서대로 기억한다.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: unknown) => {
    const index = mocks.cursor++;
    if (!(index in mocks.slots))
      mocks.slots[index] = typeof initial === "function" ? initial() : initial;
    const set = (next: unknown) => {
      mocks.slots[index] = typeof next === "function" ? next(mocks.slots[index]) : next;
    };
    return [mocks.slots[index], set];
  },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: mocks.back, replace: mocks.replace }),
}));
vi.mock("@/shared/navigation/history", () => ({ canGoBackInApp: () => false }));
vi.mock("@/features/auth/use-my-info", () => ({
  useMyInfo: () => ({ data: { userId: 7, nickname: "고구마깡" }, isFetchedAfterMount: true }),
}));
vi.mock("../use-user-profile", () => ({ useUserProfile: () => mocks.profile }));
vi.mock("../use-update-profile", () => ({
  useUpdateProfile: () => ({ save: mocks.save, isPending: false, errorMessage: null }),
}));
vi.mock("@/shared/layout/app-header", () => ({ default: () => null }));
vi.mock("@/shared/ui/leave-confirm-dialog", () => ({
  default: (props: ComponentProps<typeof LeaveConfirmDialog>) => {
    mocks.dialog = props;
    return null;
  },
}));
vi.mock("@/features/onboarding/components/profile-fields", () => ({
  default: (props: ComponentProps<typeof ProfileFields>) => {
    mocks.fields = props;
    return null;
  },
}));
vi.mock("../components/profile-photo-editor", () => ({
  default: (props: ComponentProps<typeof ProfilePhotoEditor>) => {
    mocks.photo = props;
    return null;
  },
}));
vi.mock("@/shared/ui/button", () => ({
  Button: (props: ComponentProps<typeof Button>) => {
    mocks.button = props;
    return null;
  },
}));

const render = () => {
  mocks.cursor = 0;
  return renderToStaticMarkup(<ProfileEdit />);
};
const edit = (patch: Parameters<ComponentProps<typeof ProfileFields>["onChange"]>[0]) => {
  mocks.fields.onChange(patch);
  render();
};
const clickSave = () => mocks.button.onClick?.({} as never);

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  mocks.slots = [];
  mocks.profile = {
    data: {
      userId: 7,
      nickname: "고구마깡",
      profileImageUrl: "https://image/me.png",
      bio: null,
      profileLinkUrl: null,
      interests: ["EXERCISE", "STUDY"],
    },
    error: null,
  };
  render();
});

it("바뀐 것이 없으면 저장 버튼이 비활성이고, 고치면 활성, 되돌리면 다시 비활성이다", () => {
  expect(mocks.button.disabled).toBe(true);
  edit({ nickname: "새우깡" });
  expect(mocks.button.disabled).toBe(false);
  edit({ nickname: "고구마깡", interests: ["STUDY", "EXERCISE"] });
  expect(mocks.button.disabled).toBe(true);
});

it("저장에 성공하면 화면에 머물며 안내를 보이고 저장 버튼이 다시 비활성이 된다", () => {
  edit({ nickname: "새우깡" });
  clickSave();
  const [body, options] = mocks.save.mock.calls[0];
  expect(body.nickname).toBe("새우깡");
  options.onSuccess();
  expect(render()).toContain("변경 사항이 저장되었어요!");
  expect(mocks.fields.form.nickname).toBe("새우깡");
  expect(mocks.button.disabled).toBe(true);
  expect(mocks.back).not.toHaveBeenCalled();
  expect(mocks.replace).not.toHaveBeenCalled();
});

it("저장에 실패하면 입력값과 활성 버튼을 유지한다", () => {
  edit({ nickname: "새우깡" });
  clickSave();
  expect(render()).not.toContain("변경 사항이 저장되었어요!");
  expect(mocks.fields.form.nickname).toBe("새우깡");
  expect(mocks.button.disabled).toBe(false);
});

it("저장하지 않고 나가면 다시 들어왔을 때 저장된 값과 비활성 버튼이 보인다", () => {
  edit({ nickname: "버릴이름" });
  mocks.dialog.onOpenChange(true);
  render();
  mocks.dialog.onLeave();
  render();
  expect(mocks.replace).toHaveBeenCalledWith("/my");
  expect(mocks.dialog.open).toBe(false);
  expect(mocks.fields.form.nickname).toBe("고구마깡");
  expect(mocks.button.disabled).toBe(true);
});

it("사진을 바꾸면 안내를 보이고 입력 중인 값은 그대로 둔다", () => {
  edit({ nickname: "새우깡" });
  expect(mocks.photo).toMatchObject({ userId: 7, imageUrl: "https://image/me.png" });
  mocks.photo.onChanged("프로필 사진이 변경되었어요.");
  // 사진을 바꾼 뒤 프로필 다시 받기에 실패해도 폼이 남는다.
  mocks.profile = { ...mocks.profile, error: new Error("network") };
  expect(render()).toContain("프로필 사진이 변경되었어요.");
  expect(mocks.fields.form.nickname).toBe("새우깡");
});
