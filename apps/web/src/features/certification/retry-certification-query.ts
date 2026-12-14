import { ApiError } from "@/shared/api/client";

/** 일시적인 오류만 자동 또는 수동으로 재시도한다. */
export const isTemporaryCertificationError = (error: unknown) =>
  !(error instanceof ApiError) ||
  (error.code !== "ACCOUNT_CHANGED" &&
    (error.status >= 500 || error.status === 408 || error.status === 429));

export const retryCertificationQuery = (failureCount: number, error: unknown) =>
  failureCount < 3 && isTemporaryCertificationError(error);
