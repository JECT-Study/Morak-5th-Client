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
  /** 마지막 날로 옮길 수 있는지. 이미 오늘이 마지막 날이거나 조기 종료했으면 false */
  movable: boolean;
  /** 옮기면 기간이 이동하는 일수. 음수면 앞당겨 남은 날을 지난 것으로 만들고, 양수면 지난 챌린지를 뒤로 옮긴다. */
  shiftDays: number;
  /** 끝낼 수 있는지. 마지막 날이 됐거나 지났고 조기 종료가 아니면 true */
  finishable: boolean;
};

/** 마지막 날 이동·끝내기 응답. ended는 끝내기에만 있고, false면 정산이 아직이라 서버 배치가 다시 시도한다. */
export type ChallengeActionResult = {
  challengeId: number;
  ended?: boolean;
};
