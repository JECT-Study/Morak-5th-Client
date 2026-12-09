// 테스트(vitest)가 "@/" 별칭을 풀지 못해서 이 파일의 런타임 import는 상대 경로를 쓴다.
import { ApiError } from "../../shared/api/client";
import type { RewardedAdResult } from "../../shared/native/use-rewarded-ad";
import { formatPoint } from "../point/format";

/** 광고를 본 결과를 사용자에게 알리는 문구. */
export const toRewardMessage = (result: RewardedAdResult) => {
  switch (result.status) {
    case "rewarded":
      return result.credited
        ? `${formatPoint(result.gained)}를 받았어요.`
        : "광고 시청을 확인했어요. 잠시 후 포인트가 반영돼요.";
    case "closed":
      return "광고를 끝까지 봐야 포인트를 받을 수 있어요.";
    case "failed":
      return "광고를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
    case "unavailable":
      return "지금은 광고를 볼 수 없어요.";
  }
};

/** 시청 시작 API가 거절됐을 때의 문구. 오늘 횟수를 다 쓴 경우처럼 서버가 준 메시지를 그대로 쓴다. */
export const toRewardErrorMessage = (error: unknown) =>
  error instanceof ApiError && error.status < 500
    ? error.message
    : "광고를 시작하지 못했어요. 잠시 후 다시 시도해 주세요.";

type Remaining = { remainingToday: number; dailyLimit: number };

/** 광고 보기 버튼 문구. 횟수를 알면 시안처럼 오늘 받은 횟수를 붙인다("· 오늘 2/5회"). */
export const toAdButtonLabel = (remaining: Remaining | undefined) => {
  const label = "광고 보고 500P 받기";
  if (!remaining) return label;
  const used = Math.max(0, remaining.dailyLimit - remaining.remainingToday);
  return `${label} · 오늘 ${used}/${remaining.dailyLimit}회`;
};

/** 스크린리더용 버튼 이름. "2/5회"가 받은 횟수인지 소리로 구분되게 풀어 쓴다. 모르면 null */
export const toAdButtonAriaLabel = (remaining: Remaining | undefined) => {
  if (!remaining) return null;
  const used = Math.max(0, remaining.dailyLimit - remaining.remainingToday);
  return `광고 보고 500P 받기, 오늘 ${remaining.dailyLimit}회 중 ${used}회 받음`;
};

/** 오늘 횟수를 다 써서 버튼이 비활성일 때 버튼 아래에 보이는 안내. 소진 모달과 같은 내용이다. */
export const AD_EXHAUSTED_HINT =
  "오늘 광고 보상은 모두 받았어요. 출석으로도 포인트를 받을 수 있어요.";

/** 소진 모달 본문. 하루 횟수는 서버 값(dailyLimit)을 쓰고, 모르면 5회로 둔다. */
export const toAdLimitDescription = (remaining: Remaining | undefined) =>
  `자정에 다시 ${remaining?.dailyLimit ?? 5}회로 초기화되며,\n출석으로도 받을 수 있어요.`;

/** 광고 시청 확인 모달의 남은 횟수 줄("오늘 남은 횟수 3/5회"). 모르면 null */
export const toAdRemainingLine = (remaining: Remaining | undefined) =>
  remaining ? `오늘 남은 횟수 ${remaining.remainingToday}/${remaining.dailyLimit}회` : null;
