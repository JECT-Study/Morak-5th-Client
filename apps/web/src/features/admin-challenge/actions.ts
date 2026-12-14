import type { AdminChallenge } from "./types";

export type ChallengeAction = "last-day" | "finish";

const shiftText = (shiftDays: number) =>
  shiftDays < 0 ? `${-shiftDays}일 앞당겨요` : `${shiftDays}일 뒤로 옮겨요`;

/** 확인 창에 보여줄 문구 */
export const confirmCopy = (action: ChallengeAction, challenge: AdminChallenge) =>
  action === "last-day"
    ? {
        title: "챌린지를 마지막 날로 옮길까요?",
        description: `${challenge.title}의 기간 길이는 그대로 두고, 오늘이 마지막 날이 되도록 시작일·종료일을 ${shiftText(challenge.shiftDays)}. 기존 인증도 같이 옮기며 원래 날짜로 되돌릴 수 없어요.`,
        warning:
          "인증이 없는 지난 날은 참여 중인 사람의 성공으로 채워요. 달성률·포인트 정산·메달에도 성공으로 반영돼요.",
        confirmLabel: "마지막 날로 옮기기",
      }
    : {
        title: "챌린지를 끝내고 정산할까요?",
        // 종료일이 오늘이면(shiftDays 0) 서버가 하루 앞당기고 빈 날을 채운다. 이미 지났으면 그대로 정산한다.
        description: `${challenge.title} 챌린지를 지금 끝내고 결과를 확정해요. ${
          challenge.shiftDays === 0 ? "기간이 하루 앞당겨져 종료일이 어제가 돼요. " : ""
        }끝낸 챌린지는 다시 열 수 없어요.`,
        warning:
          challenge.shiftDays === 0
            ? "오늘 인증을 아직 안 올린 사람도 성공으로 처리돼요. 테스트 중이라면 테스터가 인증을 올리고 승인까지 한 뒤에 눌러 주세요."
            : "종료일이 이미 지난 챌린지라 날짜는 옮기지 않아요. 인증이 없는 날은 실패로 정산돼요.",
        confirmLabel: "끝내고 정산하기",
      };
