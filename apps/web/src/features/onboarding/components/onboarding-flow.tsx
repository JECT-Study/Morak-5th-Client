"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

import type { MyUserInfo } from "@/features/auth/types";
import { useMyInfo } from "@/features/auth/use-my-info";
import AppHeader from "@/shared/layout/app-header";
import { PushPromptDialog } from "@/shared/native/push-dialogs";
import { usePushPrompt } from "@/shared/native/use-push-prompt";
import { Button } from "@/shared/ui/button";
import { DirectionalTransition, type NavDirection } from "@/shared/ui/directional-transition";
import { Skeleton } from "@/shared/ui/skeleton";

import {
  isProfileBlocked,
  toOnboardingRequest,
  validateProfile,
  type ProfileForm,
} from "../profile";
import { useOnboardingGuard } from "../use-onboarding-guard";
import {
  NICKNAME_TAKEN,
  useCheckNickname,
  useCompleteOnboarding,
} from "../use-onboarding-mutations";
import { useProfileForm } from "../use-profile-form";
import DoneStep, { preloadReadyImage } from "./done-step";
import GuideStep, { GUIDES, type GuideValue } from "./guide-step";
import ProfileStep from "./profile-step";
import StartStep from "./start-step";

type Step = "start" | "profile" | "guide" | "done";

const STEP_TITLE: Record<Step, string> = {
  start: "모락 시작하기",
  profile: "모락 시작하기",
  guide: "모락 이용 안내",
  done: "준비 완료",
};

/** 뒤로가기로 돌아갈 단계. 시작 화면은 처음이라 뒤로가기가 없다. 완료 화면도 이용 안내로 돌아간다. */
const PREV_STEP: Partial<Record<Step, Step>> = {
  profile: "start",
  guide: "profile",
  done: "guide",
};

/**
 * 온보딩 4화면(시작 → 정보 입력 → 이용 안내 → 준비 완료). Figma "온보딩".
 * - 약관 동의 전이면 로그인 화면의 약관 시트로, 이미 온보딩을 마쳤으면 홈으로 보낸다.
 * - 입력값은 이 화면 안에서만 들고 있다가 '확인했어요'에서 한 번에 저장한다.
 *   중간에 나갔다 오면 처음부터 다시 한다(건너뛰기 없음).
 * - 이용 안내는 모든 항목을 확인해야 '확인했어요'를 누를 수 있다.
 */
export default function OnboardingFlow() {
  const { data: me, isError, refetch, isRefetching, isFetchedAfterMount } = useMyInfo(true);
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const currentUser = hydrated && isFetchedAfterMount && !isError ? me : undefined;
  if (!currentUser) {
    return (
      <div className="bg-background-primary flex flex-1 flex-col">
        <AppHeader centered title="모락 시작하기" />
        <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4">
          {hydrated && isError ? (
            <>
              <p role="alert" className="text-body-md font-body-normal text-fg-tertiary">
                정보를 불러오지 못했어요.
              </p>
              <Button variant="outline" size="md" onClick={() => refetch()} disabled={isRefetching}>
                다시 시도
              </Button>
            </>
          ) : (
            <div aria-busy="true" aria-label="정보를 불러오는 중" className="w-full">
              <Skeleton className="rounded-12 h-20" />
            </div>
          )}
        </main>
      </div>
    );
  }
  return <OnboardingForm key={currentUser.userId} me={currentUser} />;
}

const subscribe = () => () => {};

function OnboardingForm({ me }: { me: MyUserInfo }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("start");
  // 마지막으로 넘어간 방향. 처음 그릴 때는 null이라 움직이지 않는다.
  const [direction, setDirection] = useState<NavDirection | null>(null);
  const [confirmed, setConfirmed] = useState<GuideValue[]>([]);

  // 완료 화면 이미지를 미리 받아 둔다(같은 주소는 React가 한 번만 넣는다).
  preloadReadyImage();

  const { form, errors, updateForm, validate, setFieldError } = useProfileForm(
    me ? me.nickname : undefined,
  );
  const nicknameCheck = useCheckNickname();
  const onboarding = useCompleteOnboarding({
    onNicknameTaken: () => {
      setFieldError("nickname", NICKNAME_TAKEN);
      moveTo("profile", "nav-back");
    },
  });

  // 저장에 성공하면 내 정보가 먼저 onboarded로 바뀌고, 완료 단계로는 전환 애니메이션 뒤에 넘어간다.
  // 그 사이에 가드가 "이미 온보딩함"으로 보고 홈으로 보내지 않도록, 저장 중·저장 후에는 검사하지 않는다.
  useOnboardingGuard({
    me,
    isError: false,
    enabled: step !== "done" && !onboarding.isPending && !onboarding.isCompleted,
  });

  /** 단계를 바꾼다. 방향에 따라 DirectionalTransition이 새 단계를 오른쪽·왼쪽에서 밀어 넣는다. */
  function moveTo(next: Step, nextDirection: NavDirection = "nav-forward") {
    setDirection(nextDirection);
    setStep(next);
  }

  // 새 단계는 맨 위부터 보이게 한다. 새 단계를 그린 직후, 화면에 보이기 전에 올린다.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const profileBlocked = isProfileBlocked(form, errors);
  const showFieldError = (field: keyof ProfileForm, values: ProfileForm = form) => {
    const message = validateProfile(values)[field];
    if (message) setFieldError(field, message);
  };
  const blurTimers = useRef<Partial<Record<keyof ProfileForm, number>>>({});
  const changeProfile = (patch: Partial<ProfileForm>) => {
    // 고친 칸에 예약된 문구는 고치기 전 값 기준이라 버린다.
    for (const field of Object.keys(patch) as (keyof ProfileForm)[])
      window.clearTimeout(blurTimers.current[field]);
    updateForm(patch);
    // 마지막 관심 분야까지 끄면 바로 알린다.
    if (patch.interests) showFieldError("interests", { ...form, ...patch });
  };
  // 이미 쓰는 닉네임 문구를 지우지 않게 validate()로 통째로 바꾸지 않고 칸별로 더한다.
  const showAllErrors = () =>
    (Object.keys(form) as (keyof ProfileForm)[]).forEach((field) => showFieldError(field));
  // 칸을 떠날 때 문구가 바로 끼어들면 아래 칩이 밀려 누르던 탭이 빗나간다. 탭이 끝난 뒤에 보인다.
  const showFieldErrorAfterTap = (field: keyof ProfileForm) => {
    blurTimers.current[field] = window.setTimeout(() => showFieldError(field), 200);
  };

  const goToGuide = () => {
    if (!validate()) return;
    // 서버에 이미 등록된 닉네임은 중복 확인만 생략한다. 다른 필드는 위에서 모두 검사한다.
    if (me?.nickname) {
      moveTo("guide");
      return;
    }
    nicknameCheck.mutate(form.nickname.trim(), {
      onSuccess: ({ available }) => {
        if (available) moveTo("guide");
        else setFieldError("nickname", NICKNAME_TAKEN);
      },
      onError: () => setFieldError("nickname", "닉네임을 확인하지 못했어요. 다시 시도해 주세요."),
    });
  };

  // 이미 저장을 마치고 완료 화면에서 돌아온 경우에는 다시 저장하지 않고(서버가 USER_003으로 거절) 완료로 간다.
  const finish = () =>
    onboarding.isCompleted
      ? moveTo("done")
      : onboarding.complete(
          { ...toOnboardingRequest(form), nickname: me?.nickname || form.nickname.trim() },
          { onSuccess: () => moveTo("done") },
        );

  const changeConfirm = (value: GuideValue, checked: boolean) =>
    setConfirmed((prev) =>
      checked ? [...new Set([...prev, value])] : prev.filter((item) => item !== value),
    );
  const allConfirmed = GUIDES.every(({ value }) => confirmed.includes(value));

  // 완료를 누르면 앱에서 권한을 아직 묻지 않은 경우만 푸시 사전 안내를 띄운다. 그 밖에는 바로 넘어간다.
  const pushPrompt = usePushPrompt();
  const [pushDialogOpen, setPushDialogOpen] = useState(false);
  const goToChallenges = () => router.replace("/challenges");
  const done = () => (pushPrompt.needed ? setPushDialogOpen(true) : goToChallenges());
  const skipPush = () => {
    pushPrompt.later();
    goToChallenges();
  };
  // 알림받기를 누른 뒤에야 기기 권한 팝업을 띄운다(iOS는 한 번 거절하면 앱에서 다시 물을 수 없다).
  const allowPush = async () => {
    await pushPrompt.allow();
    goToChallenges();
  };

  const action = {
    start: { label: "다음", onClick: () => moveTo("profile"), disabled: false },
    profile: { label: "다음", onClick: goToGuide, disabled: profileBlocked },
    guide: { label: "확인했어요", onClick: finish, disabled: !allConfirmed },
    done: { label: "완료", onClick: done, disabled: false },
  }[step];

  const pending = nicknameCheck.isPending || onboarding.isPending;
  const prev = PREV_STEP[step];

  return (
    // 옆에서 밀려 들어오는 동안 가로 스크롤이 생기지 않게 넘치는 부분을 자른다.
    <div className="bg-background-primary flex flex-1 flex-col overflow-x-clip">
      <AppHeader
        centered
        nested={prev !== undefined}
        onBack={prev ? () => moveTo(prev, "nav-back") : undefined}
        title={STEP_TITLE[step]}
      />
      <DirectionalTransition key={step} direction={direction}>
        {/* 위아래 여백 차이(30)는 시작·완료 화면의 묶음을 시안처럼 화면 전체의 가운데에 두기 위한 것이다. */}
        <main className="flex flex-1 flex-col px-4 pt-[34px] pb-1">
          {step === "start" && <StartStep />}
          {step === "profile" && (
            <ProfileStep
              form={form}
              errors={errors}
              onChange={changeProfile}
              onFieldBlur={showFieldErrorAfterTap}
              nicknameLocked={!!me?.nickname}
            />
          )}
          {step === "guide" && <GuideStep confirmed={confirmed} onConfirmChange={changeConfirm} />}
          {step === "done" && <DoneStep />}
        </main>
      </DirectionalTransition>
      <div className="bg-background-primary sticky bottom-0 flex flex-col gap-2 px-4 pt-5 pb-[calc(var(--safe-area-bottom)+20px)]">
        {onboarding.errorMessage && (
          <p role="alert" className="text-label-sm font-label-normal text-danger">
            {onboarding.errorMessage}
          </p>
        )}
        {/* 비활성 버튼은 누름을 받지 않아 바깥이 받는다. 막힌 '다음'을 누르면 남은 칸의 오류 문구를 모두 보인다. */}
        <div onClick={step === "profile" && profileBlocked ? showAllErrors : undefined}>
          <Button fullWidth disabled={pending || !me || action.disabled} onClick={action.onClick}>
            {action.label}
          </Button>
        </div>
      </div>
      <PushPromptDialog
        open={pushDialogOpen && pushPrompt.needed}
        onLater={skipPush}
        onConfirm={allowPush}
      />
    </div>
  );
}
