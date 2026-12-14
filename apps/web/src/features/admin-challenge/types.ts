/** 챌린지 상태 중 운영진 목록에 내려오는 것만. FINALIZING은 종료일이 지나거나 조기 종료해 결과 확정을 기다리는 상태다. */
export type RunningChallengeStatus = "IN_PROGRESS" | "FINALIZING";

/** GET /admin/challenges 응답의 한 줄 (Swagger AdminChallengeItem) */
export type AdminChallenge = {
  challengeId: number;
  title: string;
  status: RunningChallengeStatus;
  /** yyyy-MM-dd (KST 날짜) */
  startDate: string;
  endDate: string;
  currentCount: number;
  pointAmount: number;
  earlyEnded: boolean;
  /** 마지막 날로 되돌릴 수 있는지. 이미 오늘이 마지막 날이거나 조기 종료했으면 false */
  movable: boolean;
  /** 되돌리면 새로 의무일이 되는 지난 날짜 수 */
  missedDays: number;
};
