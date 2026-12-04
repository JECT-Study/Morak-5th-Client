"use client";

import { ImageIcon, LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { AlertDialog } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";

import AppHeader from "@/shared/layout/app-header";
import { todayKst } from "@/shared/lib/date";
import { Button } from "@/shared/ui/button";
import { IconButton } from "@/shared/ui/icon-button";
import { LogoutIcon } from "@/shared/ui/icons";

import { chatReadOnlyReason } from "../read-only";

import { useChatChallenge, useChatRoomIdentity } from "../use-chat-list";

/** 상세 응답이 없을 때는 기본 제목을 유지한다. */
export default function ChatRoomHeader() {
  const { id } = useParams<{ id: string }>();
  const identity = useChatRoomIdentity();
  if (
    !/^\d+$/.test(id) ||
    Number(id) <= 0 ||
    identity.isError ||
    !identity.verified ||
    !identity.data
  )
    return <AppHeader nested centered title="채팅" />;
  return <ChallengeChatHeader id={id} userId={identity.data.userId} />;
}

function ChallengeChatHeader({ id, userId }: { id: string; userId: number }) {
  const { data: challenge } = useChatChallenge(userId, id);
  const [today, setToday] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const exitButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const update = () => setToday(todayKst());
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, []);
  const reason =
    challenge && today
      ? chatReadOnlyReason(challenge.myParticipationStatus, challenge.endDate, today)
      : undefined;
  const canShowExit = reason === "ended" || reason === "left";

  return (
    <div className="bg-background-primary sticky top-0 z-10">
      <AppHeader
        nested
        centered
        title={challenge?.title ?? "채팅"}
        suffixAction={
          canShowExit && (
            <IconButton
              ref={exitButtonRef}
              aria-label="채팅방 나가기"
              size="lg"
              onClick={() => setOpen(true)}
            >
              <LogoutIcon aria-hidden />
            </IconButton>
          )
        }
        titleSuffix={
          challenge && <span className="text-fg-secondary shrink-0">{challenge.currentCount}</span>
        }
      />
      <AlertDialog.Root open={open && canShowExit} onOpenChange={setOpen}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="bg-surface-inverse/60 fixed inset-0 z-40" />
          <AlertDialog.Content
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              exitButtonRef.current?.focus();
            }}
            className="bg-surface-primary rounded-16 fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-32px)] max-w-[320px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-4 p-4 text-center outline-none"
          >
            <div
              aria-hidden
              className="bg-surface-secondary text-fg-tertiary rounded-16 flex size-20 items-center justify-center"
            >
              <ImageIcon className="size-6" />
            </div>
            <div className="flex flex-col gap-2">
              <AlertDialog.Title className="text-title-3 font-title text-fg-primary">
                {challenge?.title}
              </AlertDialog.Title>
              <AlertDialog.Description className="text-body-md text-fg-secondary">
                채팅방을 나가시겠어요?
                <br />
                현재 채팅방 나가기 기능을 이용할 수 없어요.
              </AlertDialog.Description>
            </div>
            <div className="flex w-full gap-2">
              <AlertDialog.Cancel asChild>
                <Button variant="neutral" className="min-w-0 flex-1">
                  닫기
                </Button>
              </AlertDialog.Cancel>
              <Button disabled className="min-w-0 flex-1">
                퇴장하기
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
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
