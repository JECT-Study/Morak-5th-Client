"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useMyInfo } from "@/features/auth/use-my-info";
import ProfileFields from "@/features/onboarding/components/profile-fields";
import { toOnboardingRequest, type ProfileForm } from "@/features/onboarding/profile";
import { useProfileForm } from "@/features/onboarding/use-profile-form";
import { NICKNAME_TAKEN } from "@/features/onboarding/use-onboarding-mutations";
import AppHeader from "@/shared/layout/app-header";
import { canGoBackInApp } from "@/shared/navigation/history";
import { Button } from "@/shared/ui/button";
import LeaveConfirmDialog from "@/shared/ui/leave-confirm-dialog";
import { Skeleton } from "@/shared/ui/skeleton";
import { Toast, useToast } from "@/shared/ui/toast";

import type { UserProfile } from "../types";
import { useUpdateProfile } from "../use-update-profile";
import { useUserProfile } from "../use-user-profile";
import ProfilePhotoEditor from "./profile-photo-editor";

const toForm = (profile: UserProfile): ProfileForm => ({
  nickname: profile.nickname,
  bio: profile.bio ?? "",
  link: profile.profileLinkUrl ?? "",
  interests: profile.interests,
});

/** 저장하면 서버에 보낼 값이 같으면 바뀐 게 없는 것으로 본다(공백만 바꾼 경우, 관심 분야를 껐다 켠 경우 등). */
const requestKey = (form: ProfileForm) => {
  const request = toOnboardingRequest(form);
  return JSON.stringify({ ...request, interests: [...request.interests].sort() });
};

/**
 * 정보 수정(위키 6.4, Figma `5051:40987`·`5051:41409`·`5051:41523`). 사진과 지금 프로필 값을 채운 입력칸 → 하단 "변경 사항 저장".
 * - 사진은 시트에서 적용하면 바로 저장된다. 아래 저장 버튼과는 상관없다.
 * - 바뀐 게 없으면 저장 버튼은 비활성이다.
 * - 저장 성공: 이 화면에 머물며 "변경 사항이 저장되었어요!"를 띄우고 저장 버튼은 다시 비활성이 된다.
 * - 저장 실패: 입력값을 그대로 두고 다시 시도할 수 있게 한다.
 * - `<`: 바꾼 게 있으면 "수정한 내용을 저장하지 않고 나갈까요?"(나가기 / 계속 수정), 없으면 바로 마이페이지로.
 */
export default function ProfileEdit() {
  const {
    data: me,
    error: meError,
    refetch: refetchMe,
    isRefetching: isRefetchingMe,
    isFetchedAfterMount,
  } = useMyInfo(true);
  const verifiedMe = isFetchedAfterMount && !meError ? me : undefined;
  const { data: profile, error, refetch, isRefetching } = useUserProfile(verifiedMe?.userId);

  // 이미 받은 프로필이 있으면 다시 받기에 실패해도(저장·사진 변경 뒤) 입력하던 화면을 유지한다.
  if (meError || (error && !profile)) {
    return (
      <>
        <AppHeader nested centered borderless title="정보 수정" backHref="/my" />
        <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4">
          <p className="text-body-md font-body-normal text-fg-tertiary">
            정보를 불러오지 못했어요.
          </p>
          <Button
            variant="outline"
            size="md"
            onClick={() => (meError ? refetchMe() : refetch())}
            disabled={isRefetching || isRefetchingMe}
          >
            다시 시도
          </Button>
        </main>
      </>
    );
  }

  if (!verifiedMe || !profile || profile.userId !== verifiedMe.userId) {
    return (
      <>
        <AppHeader nested centered borderless title="정보 수정" backHref="/my" />
        <main aria-busy="true" aria-label="정보를 불러오는 중" className="flex flex-col gap-4 p-4">
          <Skeleton className="rounded-12 h-20" />
          <Skeleton className="rounded-12 h-20" />
          <Skeleton className="rounded-12 h-20" />
        </main>
      </>
    );
  }

  // 프로필이 온 뒤에 폼을 만들어야 처음 값이 채워진다.
  return (
    <ProfileEditForm key={verifiedMe.userId} profile={profile} nickname={verifiedMe.nickname} />
  );
}

function ProfileEditForm({ profile, nickname }: { profile: UserProfile; nickname: string | null }) {
  const router = useRouter();
  const toast = useToast();
  // 마지막으로 저장된 값. 저장에 성공하면 보낸 값으로 바꾼다.
  const [saved, setSaved] = useState(() => ({ ...toForm(profile), nickname: nickname ?? "" }));
  const { form, errors, updateForm, validate, setFieldError } = useProfileForm(undefined, saved);
  const { save, isPending, errorMessage } = useUpdateProfile({
    userId: profile.userId,
    onNicknameTaken: () => setFieldError("nickname", NICKNAME_TAKEN),
  });
  const [leaving, setLeaving] = useState(false);
  const dirty = requestKey(form) !== requestKey(saved);

  // 정보 수정은 마이페이지에서만 들어오므로 기록을 되돌려 나간다. replace로 가면 마이페이지가 두 번 쌓여
  // 뒤로가기를 한 번 더 눌러야 한다. 이 화면으로 바로 들어왔으면(기록 없음) 마이페이지로 바꿔 넣는다.
  const goMyPage = () => (canGoBackInApp() ? router.back() : router.replace("/my"));

  // 떠난 화면은 Activity로 남는다. 버린 입력값과 확인창이 다시 들어왔을 때 보이지 않게 되돌리고 나간다.
  const discardAndLeave = () => {
    updateForm(saved);
    setLeaving(false);
    goMyPage();
  };

  const submit = () => {
    if (!validate()) return;
    save(toOnboardingRequest(form), {
      onSuccess: () => {
        setSaved(form);
        toast.show("변경 사항이 저장되었어요!");
      },
    });
  };

  return (
    <>
      <AppHeader
        nested
        centered
        borderless
        title="정보 수정"
        onBack={() => (dirty ? setLeaving(true) : goMyPage())}
      />
      <main className="flex flex-1 flex-col gap-[27px] px-4 pt-6">
        <div className="flex justify-center">
          <ProfilePhotoEditor
            userId={profile.userId}
            imageUrl={profile.profileImageUrl}
            onChanged={toast.show}
          />
        </div>
        {/* 입력칸 사이 간격은 시안대로 20(온보딩과 같이 쓰는 묶음의 기본값은 28). */}
        <div className="*:gap-5">
          <ProfileFields form={form} errors={errors} onChange={updateForm} nicknameLocked={false} />
        </div>
      </main>
      <div className="bg-background-primary sticky bottom-0 flex flex-col gap-2 px-4 pt-3 pb-[calc(var(--safe-area-bottom)+20px)]">
        {errorMessage && (
          <p role="alert" className="text-label-sm font-label-normal text-danger text-center">
            {errorMessage}
          </p>
        )}
        <Button fullWidth onClick={submit} disabled={!dirty || isPending}>
          {isPending ? "저장하는 중이에요" : "변경 사항 저장"}
        </Button>
      </div>

      {/* 저장 버튼(높이 48, 아래 여백 20) 위로 12 띄운다. */}
      <Toast message={toast.message} bottom={80} />

      <LeaveConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title={"수정한 내용을\n저장하지 않고 나갈까요?"}
        stayLabel="계속 수정"
        onLeave={discardAndLeave}
      />
    </>
  );
}
