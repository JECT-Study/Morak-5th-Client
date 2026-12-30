"use client";

import Image from "next/image";
import { AlertDialog } from "radix-ui";
import { useState, type ReactNode } from "react";

import { formatPoint } from "@/features/point/format";
import { ApiError } from "@/shared/api/client";
import { cn } from "@/shared/lib/utils";
import { useRewardedAd } from "@/shared/native/use-rewarded-ad";
import { Button } from "@/shared/ui/button";
import { Modal, ModalBody, ModalDescription, ModalFooter, ModalTitle } from "@/shared/ui/modal";

import {
  toAdButtonAriaLabel,
  toAdButtonLabel,
  toAdLimitDescription,
  toAdRemainingLine,
  toRewardErrorMessage,
  toRewardMessage,
} from "../messages";
import { useAdRemaining } from "../use-ad-remaining";

/**
 * 광고 보기 버튼에 필요한 값. label은 시안 문구("광고 보고 500P 받기 · 오늘 2/5회"),
 * ariaLabel은 스크린리더용 풀어 쓴 문구(횟수를 모르면 undefined),
 * 오늘 횟수를 다 썼으면 버튼을 눌렀을 때 확인 모달 대신 소진 모달을 띄운다.
 */
type TriggerState = {
  pending: boolean;
  label: string;
  ariaLabel: string | undefined;
};

type Props = {
  children: (open: () => void, state: TriggerState) => ReactNode;
  unavailable?: ReactNode;
  onRewarded?: () => void;
};

export function AdRewardFlow({ children, unavailable = null, onRewarded }: Props) {
  const { available, show, isPending, isCheckingCredit } = useRewardedAd();
  const { data: remaining } = useAdRemaining(available);
  const remainingLine = toAdRemainingLine(remaining);
  const [dialog, setDialog] = useState<"confirm" | "limit" | "success" | null>(null);
  const [gained, setGained] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  const watch = async () => {
    setMessage(null);
    try {
      const result = await show();
      if (result.status === "rewarded") onRewarded?.();
      if (result.status === "rewarded" && result.credited) {
        setGained(result.gained);
        setDialog("success");
      } else {
        setDialog(null);
        setMessage(toRewardMessage(result));
      }
    } catch (error) {
      if (error instanceof ApiError && error.code === "AD_DAILY_LIMIT_EXCEEDED") setDialog("limit");
      else {
        setDialog(null);
        setMessage(toRewardErrorMessage(error));
      }
    }
  };

  return (
    <>
      {available
        ? children(
            () => {
              setMessage(null);
              setDialog(remaining?.remainingToday === 0 ? "limit" : "confirm");
            },
            {
              pending: isPending,
              label: toAdButtonLabel(remaining),
              ariaLabel: toAdButtonAriaLabel(remaining) ?? undefined,
            },
          )
        : unavailable}
      {message && (
        <p role="status" className="text-body-sm text-fg-secondary">
          {message}
        </p>
      )}
      <Modal
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open && !isPending) setDialog(null);
        }}
      >
        <ModalBody className={cn("items-center text-center", dialog !== "limit" && "pt-6")}>
          <ModalTitle className="whitespace-pre-line">
            {dialog === "confirm"
              ? "광고 시청"
              : dialog === "limit"
                ? "오늘 광고 보상은\n모두 받았어요!"
                : "광고 보상"}
          </ModalTitle>
          <ModalDescription
            className={
              dialog === "success" ? "text-title-3 font-title text-fg-brand" : "whitespace-pre-line"
            }
          >
            {dialog === "confirm"
              ? ["광고를 끝까지 보면 500P를 받아요!", remainingLine].filter(Boolean).join("\n")
              : dialog === "limit"
                ? toAdLimitDescription(remaining)
                : `+${formatPoint(gained)} 받았어요!`}
          </ModalDescription>
          {dialog === "success" && (
            // 시안: 제목 묶음과 코인 사이 12
            <Image
              src="/images/point-coin.svg"
              alt=""
              width={80}
              height={80}
              className="mt-1 size-20"
            />
          )}
        </ModalBody>
        {/* 광고 시청 확인만 시안(7445:30185, 320×198)의 버튼 아래 여백이 16이다. */}
        <ModalFooter className={dialog === "confirm" ? "pt-3 pb-4" : undefined}>
          {dialog === "confirm" && (
            <AlertDialog.Cancel asChild>
              <Button variant="neutral" disabled={isPending}>
                취소
              </Button>
            </AlertDialog.Cancel>
          )}
          <Button
            disabled={isPending}
            onClick={() => (dialog === "confirm" ? void watch() : setDialog(null))}
          >
            <span aria-live="polite" className="min-w-0 whitespace-normal">
              {isPending
                ? isCheckingCredit
                  ? "보상 확인 중"
                  : "광고 로딩 중"
                : dialog === "confirm"
                  ? "광고 보기"
                  : "완료"}
            </span>
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}
