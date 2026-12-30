import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/api/client";

import { isDaytime, sunTimes } from "../daylight";
import { withObject, withSubject } from "../josa";
import { confirmPurchase, describeFailure, UnknownResultError } from "../purchase";

const kst = (value: string) => new Date(`${value}+09:00`);

describe("낮과 밤(스토리보드 9쪽 확인용 시각)", () => {
  it.each([
    ["2026-06-21", "05:12", "19:57"],
    ["2026-12-21", "07:44", "17:18"],
    ["2026-12-29", "07:47", "17:22"],
  ])("%s", (date, sunrise, sunset) => {
    const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    const times = sunTimes(kst(`${date}T12:00:00`));
    expect(Math.abs(times.sunrise - minutes(sunrise))).toBeLessThanOrEqual(2);
    expect(Math.abs(times.sunset - minutes(sunset))).toBeLessThanOrEqual(2);
  });

  it("해가 떠 있는 동안만 낮이다", () => {
    expect(isDaytime(kst("2026-12-29T12:00:00"))).toBe(true);
    expect(isDaytime(kst("2026-12-29T07:30:00"))).toBe(false);
    expect(isDaytime(kst("2026-12-29T18:00:00"))).toBe(false);
  });
});

describe("받침에 맞는 조사", () => {
  it("하나만 쓴다", () => {
    expect(withObject("통기타")).toBe("통기타를");
    expect(withObject("랜턴")).toBe("랜턴을");
    expect(withSubject("해먹")).toBe("해먹이");
    expect(withSubject("캠핑카")).toBe("캠핑카가");
  });
});

describe("데려오기 결과", () => {
  const fast = { timeoutMs: 200, retryMs: 10 };

  it("연결이 끊기면 다시 확인한다", async () => {
    let calls = 0;
    const result = await confirmPurchase(async () => {
      if (++calls < 3) throw new TypeError("network");
      return "ok";
    }, fast);
    expect(result).toBe("ok");
    expect(calls).toBe(3);
  });

  it("끝내 확인하지 못하면 알 수 없음", async () => {
    await expect(
      confirmPurchase(
        async () => Promise.reject(new ApiError(502, "BACKEND_UNAVAILABLE", "")),
        fast,
      ),
    ).rejects.toBeInstanceOf(UnknownResultError);
  });

  it("서버가 거절하면 다시 보내지 않는다", async () => {
    let calls = 0;
    await expect(
      confirmPurchase(async () => {
        calls += 1;
        throw new ApiError(409, "SHOP_005", "");
      }, fast),
    ).rejects.toBeInstanceOf(ApiError);
    expect(calls).toBe(1);
  });

  it("거절 이유에 맞는 문구", () => {
    expect(describeFailure(new ApiError(409, "SHOP_002", "")).message).toBe(
      "이미 가지고 있는 상품이에요.",
    );
    expect(describeFailure(new ApiError(409, "SHOP_003", "")).dropTryOn).toBe(true);
    expect(describeFailure(new ApiError(400, "COMMON_001", "")).message).toBe(
      "데려오지 못했어요. 장작은 그대로예요.",
    );
  });
});
