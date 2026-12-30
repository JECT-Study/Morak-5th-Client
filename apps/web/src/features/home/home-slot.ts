import type { HomeBanner, HomeBannerType } from "./types";

/** 마감 시각이 지난 뒤 이만큼 기다렸다가 만료로 본다. 서버 마감이 23:59:59라 자정이 되어야 다음 내용이 온다. */
const EXPIRE_GRACE_MS = 1_000;
const MINUTE_MS = 60_000;

/** 마감까지 남은 분. 1분 미만은 1, 마감이 지났으면 0 */
export const remainingMinutes = (deadline: string, now: number) => {
  const left = Date.parse(deadline) - now;
  if (left <= -EXPIRE_GRACE_MS) return 0;
  return Math.max(1, Math.ceil(left / MINUTE_MS));
};

/** 80 → "1시간 20분", 120 → "2시간", 20 → "20분" */
export const formatRemaining = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours > 0 && `${hours}시간`, (rest > 0 || hours === 0) && `${rest}분`]
    .filter(Boolean)
    .join(" ");
};

const formatStartsIn = (daysLeft: number) => {
  if (daysLeft <= 0) return "오늘 시작해요";
  return daysLeft === 1 ? "내일 시작해요" : `${daysLeft}일 뒤에 시작해요`;
};

export type HomeSlotContent = { title: string; description: string; href: string };

type HomeSlotOptions = {
  /** DEADLINE_SOON의 마감까지 남은 분 */
  minutesLeft: number;
  /** 포인트 없는 챌린지인지. 모르면 false(시안 문구) */
  noPoint: boolean;
  /** 챌린지가 끝나 결과가 있는지. 모르면 false */
  ended: boolean;
};

/**
 * 칸에 보일 문구와 이동할 곳(Figma `7653:33826`). 어떤 종류를 보일지는 서버가 정한다.
 * 모르는 종류이거나 이동에 필요한 값이 없으면 null(칸을 숨긴다).
 */
export const toHomeSlotContent = (
  banner: HomeBanner,
  { minutesLeft, noPoint, ended }: HomeSlotOptions,
): HomeSlotContent | null => {
  const { challengeId, certificationId, count, daysLeft, pointAmount } = banner;
  if (banner.type === "BROWSE") {
    return {
      title: "다른 챌린지도 둘러보세요",
      description: "지금 모집 중이에요",
      href: "/challenges",
    };
  }
  if (challengeId === null) return null;

  const challengeTitle = banner.challengeTitle ?? "";
  const challenge = `/challenges/${challengeId}`;
  switch (banner.type as Exclude<HomeBannerType, "BROWSE">) {
    case "DEADLINE_SOON":
      return {
        title: `인증 마감 ${formatRemaining(Math.max(1, minutesLeft))} 전`,
        description: challengeTitle,
        href: `${challenge}/certifications/new`,
      };
    case "EXPELLED":
      return {
        title: "챌린지에서 퇴장됐어요",
        description: noPoint ? "이유 확인하기" : "이유와 포인트 확인하기",
        // 결과는 챌린지가 끝나야 만들어진다. 그 전에는 이유와 차감 포인트가 적힌 퇴장 알림을 보여 준다.
        href: ended ? `${challenge}/results` : "/notifications",
      };
    case "CERTIFICATION_REJECTED":
      if (certificationId === null) return null;
      return {
        title: "인증이 반려됐어요",
        description: "반려된 이유 확인하기",
        href: `${challenge}/certifications/${certificationId}`,
      };
    case "LAST_CHANCE":
      return {
        title: "오늘 놓치면 퇴장돼요",
        description: challengeTitle,
        href: `${challenge}/certifications/new`,
      };
    case "NOT_JOINED":
      return pointAmount === null
        ? { title: "참여하지 못했어요", description: challengeTitle, href: "/notifications" }
        : {
            title: "참여하지 못했어요",
            description: `${pointAmount.toLocaleString("ko-KR")}P를 돌려드렸어요`,
            href: "/my/points",
          };
    case "CHALLENGE_ENDED":
      return {
        title: "챌린지가 끝났어요",
        description: noPoint ? "결과 보기" : "결과와 환급 포인트 보기",
        href: `${challenge}/results`,
      };
    case "PENDING_APPLICATIONS":
      if (count === null) return null;
      return {
        title: `참여 신청이 ${count}건 있어요`,
        description: challengeTitle,
        href: `${challenge}/manage/requests`,
      };
    case "TODO_TODAY":
      if (count === null) return null;
      return {
        title: `오늘 인증이 ${count}개 남았어요`,
        description: challengeTitle,
        href: `${challenge}/certifications/new`,
      };
    case "STARTS_SOON":
      if (daysLeft === null) return null;
      return { title: formatStartsIn(daysLeft), description: challengeTitle, href: challenge };
    case "ALL_DONE":
      return {
        title: "오늘 인증을 다 마쳤어요",
        description: "내 인증 기록 보기",
        href: `${challenge}/records`,
      };
    default:
      return null;
  }
};
