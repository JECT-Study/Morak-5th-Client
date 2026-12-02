import { Suspense } from "react";

import ChatRoomScreen from "@/features/chat/components/chat-room";
import ChatRoomHeader from "@/features/chat/components/chat-room-header";

// TODO: 종료·퇴장 상태면 readOnly("ended" | "left")를 넘긴다.
export default function ChallengeChatPage() {
  return (
    <div className="bg-background-primary flex flex-1 flex-col">
      {/* 경로의 [id]를 읽는 부분은 요청마다 달라서 Suspense 안에서 렌더링한다 */}
      <Suspense>
        <ChatRoomHeader />
        <ChatRoomScreen />
      </Suspense>
    </div>
  );
}
