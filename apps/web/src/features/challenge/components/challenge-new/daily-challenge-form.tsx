"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form";

import {
  type ChallengeCreateForm,
  challengeCreateSchema,
} from "@/features/challenge/create-schema";
import AppHeader from "@/shared/layout/app-header";
import { canGoBackInApp } from "@/shared/navigation/history";
import { Button } from "@/shared/ui/button";
import { DirectionalTransition, type NavDirection } from "@/shared/ui/directional-transition";
import FormTextField from "@/shared/ui/form-text-field";
import FormTextarea from "@/shared/ui/form-textarea";
import RecruitmentSection from "../recruitment/recruitment-section";
import { useCreateChallenge } from "../../use-create-challenge";
import CategorySelect from "./category-select";
import CoverImagePicker from "./cover-image-picker";
import LeaveConfirmDialog from "./leave-confirm-dialog";
import PeriodField from "./period-field";

type Step = 1 | 2 | 3;

/**
 * 단계별로 검사할 필드(화면에 보이는 순서). "다음"을 누르면 이 필드만 검사하고,
 * 실패하면 이 순서로 첫 에러 칸에 포커스를 준다.
 */
const STEP_FIELDS: Record<Step, FieldPath<ChallengeCreateForm>[]> = {
  1: ["category", "title", "description", "purpose"],
  2: ["commonMission", "verificationRules"],
  3: ["startDate", "endDate", "visibility", "capacity", "usePoint", "pointAmount", "message"],
};

const STEP_TITLE: Record<Step, string> = {
  1: "어떤 챌린지 모임을 만들까요?",
  2: "챌린지 모임에서\n수행할 미션을 작성해주세요",
  3: "일정 및 모집조건을 작성해주세요",
};

/**
 * 데일리 챌린지 만들기 3단계(Figma 4687:21999 → 4690:23832 → 4725:24286).
 * 1) 대표 사진·카테고리·제목·한줄 소개·주요 목적  2) 미션·인증 방법  3) 진행 기간·모집 조건·한 마디
 * - 하나의 폼으로 들고 있어 단계를 오가도 입력이 남는다. 서버 요청(POST /challenges)은 마지막에 한 번 보낸다.
 * - 필수 칸이 비어 있으면 "다음"을 끈다. 눌렀을 때 형식 오류가 있으면 그 칸으로 포커스를 준다.
 * - 헤더 뒤로가기: 2·3단계는 이전 단계로, 1단계에서 입력이 있으면 나가기 확인 모달을 띄운다.
 */
export default function DailyChallengeForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  // 마지막으로 넘어간 방향. 처음 그릴 때는 null이라 움직이지 않는다.
  const [direction, setDirection] = useState<NavDirection | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);
  // 대표 사진은 선택 항목이고 파일이라 폼 검증(zod) 밖에서 들고 있는다.
  const [coverImage, setCoverImage] = useState<File | null>(null);

  const {
    register,
    control,
    handleSubmit,
    trigger,
    setFocus,
    getFieldState,
    formState: { errors, isDirty, isValid },
  } = useForm<ChallengeCreateForm>({
    resolver: zodResolver(challengeCreateSchema),
    mode: "onChange",
    shouldFocusError: false,
    defaultValues: {
      title: "",
      description: "",
      commonMission: "",
      verificationRules: "",
      purpose: "",
      message: "",
      startDate: "",
      endDate: "",
      visibility: "PUBLIC",
      capacity: 3,
      usePoint: false,
      pointAmount: 1000,
    },
  });
  const values = useWatch({ control });
  const { mutate, isPending, errorMessage } = useCreateChallenge();

  // 새 단계는 맨 위부터 보이게 한다.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const moveTo = (next: Step, nextDirection: NavDirection) => {
    setDirection(nextDirection);
    setStep(next);
  };

  const focusFirstError = (fields: FieldPath<ChallengeCreateForm>[]) => {
    const first = fields.find((name) => getFieldState(name).invalid);
    if (first) setFocus(first);
  };

  const goNext = async () => {
    const fields = STEP_FIELDS[step];
    if (!(await trigger(fields))) {
      focusFirstError(fields);
      return;
    }
    if (step < 3) moveTo((step + 1) as Step, "nav-forward");
  };

  const leave = () => {
    if (canGoBackInApp()) router.back();
    else router.replace("/");
  };

  const handleBack = () => {
    if (step > 1) moveTo((step - 1) as Step, "nav-back");
    else if (isDirty || coverImage) setLeaveOpen(true);
    else leave();
  };

  // 필수 칸이 모두 채워져야 "다음"을 누를 수 있다(시안의 비활성 버튼).
  const filled = (text: string | undefined) => !!text?.trim();
  const canProceed =
    step === 1
      ? !!values.category && filled(values.title) && filled(values.description)
      : step === 2
        ? filled(values.commonMission) && filled(values.verificationRules)
        : isValid;

  // 실패해도 입력값은 그대로 두어 버튼만 다시 누르면 재시도된다.
  const onSubmit = (formValues: ChallengeCreateForm) => mutate({ values: formValues, coverImage });

  return (
    <div className="bg-background-primary flex flex-1 flex-col">
      <AppHeader nested title="데일리 챌린지 만들기" onBack={handleBack} />
      <form
        onSubmit={(event) => {
          // 1·2단계에서 입력칸 Enter는 "다음"과 같다.
          if (step < 3) {
            event.preventDefault();
            if (canProceed) void goNext();
            return;
          }
          void handleSubmit(onSubmit, () => focusFirstError(STEP_FIELDS[3]))(event);
        }}
        noValidate
        className="flex flex-1 flex-col"
      >
        <DirectionalTransition key={step} direction={direction}>
          <main className="flex flex-1 flex-col gap-6 px-4 pt-[34px] pb-3">
            <h2 className="text-title-2-5 font-title text-fg-neutral whitespace-pre-line">
              {STEP_TITLE[step]}
            </h2>
            <div className="flex flex-col gap-5">
              {step === 1 && (
                <>
                  <CoverImagePicker value={coverImage} onChange={setCoverImage} />
                  <Controller
                    name="category"
                    control={control}
                    render={({ field, fieldState }) => (
                      <CategorySelect
                        ref={field.ref}
                        value={field.value}
                        onChange={field.onChange}
                        error={fieldState.error?.message}
                      />
                    )}
                  />
                  <FormTextField
                    label="챌린지 제목"
                    required
                    error={errors.title?.message}
                    maxLength={12}
                    placeholder="챌린지 제목을 입력해주세요"
                    {...register("title")}
                  />
                  <FormTextField
                    label="한줄 소개"
                    required
                    error={errors.description?.message}
                    maxLength={50}
                    placeholder="챌린지를 한 줄로 소개해 주세요"
                    {...register("description")}
                  />
                  <FormTextField
                    label="주요목적"
                    option="(선택)"
                    error={errors.purpose?.message}
                    maxLength={200}
                    placeholder="챌린지의 목표나 목적을 입력해주세요"
                    {...register("purpose")}
                  />
                </>
              )}
              {step === 2 && (
                <>
                  <FormTextField
                    label="미션"
                    required
                    error={errors.commonMission?.message}
                    maxLength={100}
                    placeholder="매일 수행할 미션을 입력해 주세요"
                    {...register("commonMission")}
                  />
                  <FormTextField
                    label="인증 방법"
                    required
                    error={errors.verificationRules?.message}
                    maxLength={200}
                    placeholder="예) 매일 아침 7시에 시계 사진 찍기"
                    {...register("verificationRules")}
                  />
                </>
              )}
              {step === 3 && (
                <>
                  <PeriodField control={control} />
                  <RecruitmentSection control={control} />
                  <FormTextarea
                    label="함께 할 사람들에게 한 마디"
                    option="(선택)"
                    error={errors.message?.message}
                    maxLength={30}
                    rows={2}
                    counter
                    showCounter={false}
                    placeholder="예 : 아침형 인간이 되고 싶은 기획자"
                    {...register("message")}
                  />
                </>
              )}
            </div>
          </main>
        </DirectionalTransition>

        <div className="bg-background-primary sticky bottom-0 flex flex-col gap-2 px-4 pt-2 pb-[calc(var(--safe-area-bottom)+8px)]">
          {step === 3 && errorMessage && (
            <p role="alert" className="text-body-sm text-danger">
              {errorMessage}
            </p>
          )}
          {step < 3 ? (
            <Button type="button" fullWidth disabled={!canProceed} onClick={() => void goNext()}>
              다음
            </Button>
          ) : (
            <Button type="submit" fullWidth disabled={isPending || !canProceed}>
              챌린지 생성하기
            </Button>
          )}
        </div>
      </form>

      <LeaveConfirmDialog open={leaveOpen} onOpenChange={setLeaveOpen} onLeave={leave} />
    </div>
  );
}
