import type { ChallengeView } from "@/features/challenge/types";
import { accountRoute } from "@/shared/api/account-route";

/** 계정을 확인한 챌린지 상세. 개인 기록과 함께 쓰는 응답의 계정 혼선을 막는다. */
export async function GET(
  request: Request,
  { params }: RouteContext<"/api/challenges/[id]/account">,
) {
  const { id } = await params;
  return accountRoute<ChallengeView>(request, `/challenges/${encodeURIComponent(id)}`);
}
