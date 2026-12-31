import type { ChallengeView } from "@/features/challenge/types";
import AppHeader from "@/shared/layout/app-header";
import { LockIcon, UnlockIcon } from "@/shared/ui/icons";

/**
 * 채팅방 헤더(Figma Header/notification Type=Chating). 1줄은 제목(말줄임)과 인원 수,
 * 2줄은 공개 여부다. 챌린지 정보가 없으면 기본 제목만 보인다.
 */
export default function ChatRoomHeader({
  challenge,
}: {
  challenge?: Pick<ChallengeView, "title" | "currentCount" | "visibility">;
}) {
  if (!challenge) return <AppHeader nested centered title="채팅" />;
  const isPrivate = challenge.visibility === "PRIVATE";
  const showVisibility = isPrivate || challenge.visibility === "PUBLIC";
  return (
    <AppHeader
      nested
      centered
      // 시안은 긴 제목을 197px에서 줄여 뒤로가기와 떨어뜨린다.
      title={<span className="block max-w-[197px] truncate">{challenge.title}</span>}
      titleSuffix={<span className="text-fg-secondary shrink-0">{challenge.currentCount}</span>}
      subtitle={
        showVisibility && (
          <p className="text-label-sm font-label-normal text-fg-secondary flex items-center gap-1">
            {isPrivate ? (
              <LockIcon aria-hidden className="text-icon-sub size-3.5 shrink-0" />
            ) : (
              <UnlockIcon aria-hidden className="text-icon-sub size-3.5 shrink-0" />
            )}
            {isPrivate ? "비공개" : "공개"}
          </p>
        )
      }
    />
  );
}
