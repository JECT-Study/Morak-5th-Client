import { redirect } from "next/navigation";

/** 초대 코드 입력은 홈 우상단 티켓 아이콘의 모달로 옮겼다. 예전 주소로 오면 홈으로 보낸다. */
export default function InviteCodePage() {
  redirect("/");
}
