import { redirect } from "next/navigation";

/**
 * 프로젝트형 챌린지 만들기는 시안에서 빠져 숨긴다(오너 결정). 예전 주소로 들어오면 데일리 만들기로 보낸다.
 */
export default function NewProjectChallengePage() {
  redirect("/challenges/new/daily");
}
