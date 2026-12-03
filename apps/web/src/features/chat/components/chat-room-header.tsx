"use client";

import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { useParams } from "next/navigation";

import { useChallenge } from "@/features/challenge/use-challenge";
import AppHeader from "@/shared/layout/app-header";

/** 상세 응답이 없을 때는 기본 제목을 유지한다. */
export default function ChatRoomHeader() {
  const { id } = useParams<{ id: string }>();
  if (!/^\d+$/.test(id) || Number(id) <= 0) return <AppHeader nested centered title="채팅" />;
  return <ChallengeChatHeader id={id} />;
}

function ChallengeChatHeader({ id }: { id: string }) {
  const { data: challenge } = useChallenge(id);

  return (
    <div className="bg-background-primary sticky top-0 z-10">
      <AppHeader
        nested
        centered
        title={challenge?.title ?? "채팅"}
        titleSuffix={
          challenge && <span className="text-fg-secondary shrink-0">{challenge.currentCount}</span>
        }
      />
      {challenge && (challenge.visibility === "PRIVATE" || challenge.visibility === "PUBLIC") && (
        <p className="text-label-xs text-fg-secondary flex items-center justify-center gap-1 pb-2">
          {challenge.visibility === "PRIVATE" ? (
            <LockKeyhole aria-hidden className="size-3" />
          ) : (
            <LockKeyholeOpen aria-hidden className="size-3" />
          )}
          {challenge.visibility === "PRIVATE" ? "비공개" : "공개"}
        </p>
      )}
    </div>
  );
}
