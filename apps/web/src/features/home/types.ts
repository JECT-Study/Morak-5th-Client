/** 홈 알림 칸 종류(백엔드 HomeBanner.Type). 우선순위는 서버가 정한다. */
export type HomeBannerType =
  | "DEADLINE_SOON"
  | "EXPELLED"
  | "CERTIFICATION_REJECTED"
  | "LAST_CHANCE"
  | "NOT_JOINED"
  | "CHALLENGE_ENDED"
  | "PENDING_APPLICATIONS"
  | "TODO_TODAY"
  | "STARTS_SOON"
  | "ALL_DONE"
  | "BROWSE";

/** GET /users/me/home-banner 응답 data. 종류에 없는 값은 null이다. */
export type HomeBanner = {
  /** 서버가 새 종류를 더할 수 있어 string도 받는다. 모르는 종류면 칸을 숨긴다 */
  type: HomeBannerType | (string & {});
  challengeId: number | null;
  challengeTitle: string | null;
  certificationId: number | null;
  /** 소식(퇴장·반려·참여 실패·종료)일 때만 있다. 누를 때 읽음 처리해야 다음부터 안 온다 */
  notificationId: number | null;
  count: number | null;
  /** NOT_JOINED에서 돌려받은 포인트. 포인트를 걸지 않았으면 null */
  pointAmount: number | null;
  daysLeft: number | null;
  /** DEADLINE_SOON의 마감 시각. ISO 8601, KST 오프셋 예) "2026-10-05T23:59:59+09:00" */
  deadline: string | null;
};
