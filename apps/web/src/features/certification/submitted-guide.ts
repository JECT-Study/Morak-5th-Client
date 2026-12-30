/**
 * 제출 완료 팝업의 판정 안내 두 줄. 서버 판정 규칙(CertificationJudge, SubmitCertificationService.judgeDueAt)과 같다.
 * - 포인트 공개: 운영진이 판정하고 자동 승인이 없다.
 * - 그 외: 방장이 다음 날 정오까지 판정하고, 지나면 자동 승인된다. 방장 본인의 인증은 부방장이 판정한다.
 * 역할을 모르면(제출 뒤 피드를 다시 받지 못함) 누가 판정하는지는 적지 않는다.
 */
export const submittedGuide = (reviewedByStaff: boolean, myRole: string | undefined) => {
  if (reviewedByStaff) {
    return "운영진이 내일 인증을 확인해요.\n검수 전까지 사진은 공유 피드에 보이지 않아요";
  }
  const judge = myRole === undefined ? "" : myRole === "HOST" ? "부방장이 " : "방장이 ";
  return `${judge}내일 정오까지 인증을 확인해요.\n정오까지 확인하지 않으면 자동 승인돼요.`;
};
