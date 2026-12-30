import { ApiError } from "@/shared/api/client";

/** 서버가 거절했는지(결과가 확실한지). 연결 끊김·5xx·읽지 못한 응답은 결과를 모른다. */
const isRejected = (error: unknown) =>
  error instanceof ApiError && error.status < 500 && error.code !== "UNKNOWN";

export class UnknownResultError extends Error {}

/**
 * 결과를 모르면 같은 요청 번호로 다시 확인한다. 정한 시간 안에 확인하지 못하면 UnknownResultError.
 * 거절(ApiError)은 그대로 던진다.
 */
export async function confirmPurchase<T>(
  send: (signal: AbortSignal) => Promise<T>,
  { timeoutMs = 10_000, retryMs = 1_000 } = {},
): Promise<T> {
  const signal = AbortSignal.timeout(timeoutMs);
  while (!signal.aborted) {
    try {
      return await send(signal);
    } catch (error) {
      if (isRejected(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, retryMs));
    }
  }
  throw new UnknownResultError();
}

export type PurchaseFailure = {
  message: string;
  /** 입어보기에서도 빼야 하는 경우 */
  dropTryOn: boolean;
};

export function describeFailure(error: unknown): PurchaseFailure {
  if (error instanceof UnknownResultError) {
    return { message: "결과를 확인하지 못했어요. 가진 상품을 확인해 주세요.", dropTryOn: false };
  }
  const code = error instanceof ApiError ? error.code : "";
  if (code === "SHOP_002") return { message: "이미 가지고 있는 상품이에요.", dropTryOn: true };
  if (code === "SHOP_003") return { message: "판매가 끝난 상품이에요.", dropTryOn: true };
  if (code === "SHOP_005") return { message: "장작이 모자라요.", dropTryOn: false };
  return { message: "데려오지 못했어요. 장작은 그대로예요.", dropTryOn: false };
}
