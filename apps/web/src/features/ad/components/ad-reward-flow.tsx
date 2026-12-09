"use client";

import { AlertDialog } from "radix-ui";
import { useState, type ReactNode } from "react";

import { formatPoint } from "@/features/point/format";
import { ApiError } from "@/shared/api/client";
import { useRewardedAd } from "@/shared/native/use-rewarded-ad";
import { Button } from "@/shared/ui/button";

import {
  AD_EXHAUSTED_HINT,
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
 * exhausted면 오늘 횟수를 다 써서 버튼을 비활성하고 hint(소진 안내)를 버튼 아래에 보인다.
 */
type TriggerState = {
  pending: boolean;
  label: string;
  ariaLabel: string | undefined;
  exhausted: boolean;
  hint: string;
};

type Props = {
  children: (open: () => void, state: TriggerState) => ReactNode;
  unavailable?: ReactNode;
  onRewarded?: () => void;
};

export function AdRewardFlow({ children, unavailable = null, onRewarded }: Props) {
  const { available, show, isPending } = useRewardedAd();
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
              setDialog("confirm");
            },
            {
              pending: isPending,
              label: toAdButtonLabel(remaining),
              ariaLabel: toAdButtonAriaLabel(remaining) ?? undefined,
              exhausted: remaining?.remainingToday === 0,
              hint: AD_EXHAUSTED_HINT,
            },
          )
        : unavailable}
      {message && (
        <p role="status" className="text-body-sm text-fg-secondary">
          {message}
        </p>
      )}
      <AlertDialog.Root
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open && !isPending) setDialog(null);
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Overlay
            className={`fixed inset-0 z-[60] ${dialog === "success" ? "bg-surface-inverse/50" : "bg-surface-inverse/30"}`}
          />
          <AlertDialog.Content className="bg-surface-primary rounded-20 fixed top-1/2 left-1/2 z-[70] w-[calc(100%-56px)] max-w-[320px] -translate-x-1/2 -translate-y-1/2 outline-none">
            <div
              className={`flex flex-col items-center gap-2 px-5 text-center ${dialog === "limit" ? "pt-8" : "pt-6"}`}
            >
              <AlertDialog.Title className="text-title-2 font-title text-fg-neutral whitespace-pre-line">
                {dialog === "confirm"
                  ? "광고 시청"
                  : dialog === "limit"
                    ? "오늘 광고 보상은\n모두 받았어요!"
                    : "광고 보상"}
              </AlertDialog.Title>
              <AlertDialog.Description
                className={
                  dialog === "success"
                    ? "text-title-3 font-title text-fg-brand"
                    : "text-body-lg font-body-normal text-fg-tertiary whitespace-pre-line"
                }
              >
                {dialog === "confirm"
                  ? ["광고를 끝까지 보면 500P를 받아요!", remainingLine].filter(Boolean).join("\n")
                  : dialog === "limit"
                    ? toAdLimitDescription(remaining)
                    : `+${formatPoint(gained)} 받았어요!`}
              </AlertDialog.Description>
              {dialog === "success" && (
                <div
                  className="bg-surface-tertiary rounded-24 text-fg-disabled mt-1 flex size-20 items-center justify-center"
                  aria-hidden
                >
                  {/* TODO: 확정된 보상 그래픽으로 교체한다. */}
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M22.02 16.82 18.89 9.5c-.57-1.34-1.42-2.1-2.39-2.15-.96-.05-1.89.62-2.6 1.9L12 12.66c-.4.72-.97 1.15-1.59 1.2-.63.06-1.26-.27-1.77-.92l-.22-.28c-.71-.89-1.59-1.32-2.49-1.23-.9.09-1.76.71-2.18 1.72l-1.73 3.45c-.62 1.25-.56 2.7.17 3.88.73 1.18 2 1.89 3.39 1.89h12.76c1.34 0 2.59-.67 3.33-1.79.76-1.12.88-2.53.35-3.76ZM6.97 8.38a3.38 3.38 0 1 0 0-6.76 3.38 3.38 0 0 0 0 6.76Z" />
                  </svg>
                </div>
              )}
            </div>
            <div className="flex gap-2 px-4 pt-6 pb-4">
              {dialog === "confirm" && (
                <AlertDialog.Cancel asChild>
                  <Button variant="neutral" className="min-w-0 flex-1" disabled={isPending}>
                    취소
                  </Button>
                </AlertDialog.Cancel>
              )}
              <Button
                className="min-w-0 flex-1"
                disabled={isPending}
                onClick={() => (dialog === "confirm" ? void watch() : setDialog(null))}
              >
                <span aria-live="polite">
                  {isPending
                    ? "광고 보상을 확인하고 있어요"
                    : dialog === "confirm"
                      ? "광고 보기"
                      : "완료"}
                </span>
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
