"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Fragment, useEffect, useRef, useState } from "react";

import LoginPrompt from "@/features/auth/components/login-prompt";
import CertificationStory from "@/features/certification/components/certification-story";
import {
  StoryReplyForm,
  useStoryReply,
} from "@/features/certification/components/story-reply-composer";
import { useCertificationFeed } from "@/features/certification/use-certification";
import { useStoryHistory } from "@/features/certification/use-story-history";
import { useChallenge } from "@/features/challenge/use-challenge";
import { ApiError } from "@/shared/api/client";
import { todayKst } from "@/shared/lib/date";
import { Button } from "@/shared/ui/button";

import { LoadingState, Spinner } from "@/shared/ui/spinner";

import { chatDateKey } from "../format";
import { markChatRead } from "../chat-api";
import { chatReadOnlyReason } from "../read-only";
import { chatRoomsKey, useChatChallenge, useChatRoomIdentity } from "../use-chat-list";
import type { ChatMessage, ChatReply } from "../type";
import { useChatRoom } from "../use-chat-room";
import { ChatDiagnosticsLine } from "./chat-diagnostics-line";
import { ChatInput, ChatReadOnlyNotice, type ReadOnlyReason } from "./chat-input";
import ChatRoomHeader from "./chat-room-header";
import { MemberProfile } from "./member-profile";
import {
  DateDivider,
  IncomingMessage,
  OutgoingMessage,
  PendingOutgoingMessage,
  SystemMessage,
} from "./chat-message";

/** 경로의 [id]를 읽어 채팅방을 연다. 잘못된 번호면 안내만 보여준다. */
export default function ChatRoomScreen({ readOnly }: { readOnly?: ReadOnlyReason }) {
  const { id } = useParams<{ id: string }>();
  const identity = useChatRoomIdentity();
  const [marked] = useState(() => new Map<string, number>());
  const challengeId = Number(id);
  if (!Number.isInteger(challengeId) || challengeId <= 0) {
    return (
      <>
        <ChatRoomHeader />
        <p className="text-body-sm text-fg-tertiary p-4">잘못된 챌린지 번호예요.</p>
      </>
    );
  }
  if (identity.isError) {
    return (
      <>
        <ChatRoomHeader />
        {identity.error instanceof ApiError && identity.error.status === 401 ? (
          <LoginPrompt message="로그인하고 팀 채팅을 확인해 보세요." />
        ) : (
          <div className="flex flex-col items-center gap-4 px-4 py-16">
            <p className="text-body-md text-fg-tertiary">계정을 확인하지 못했어요.</p>
            <Button variant="outline" size="md" onClick={() => void identity.refetch()}>
              다시 시도
            </Button>
          </div>
        )}
      </>
    );
  }
  if (!identity.verified || !identity.data) return <ChatRoomLoading />;
  return (
    <ChatRoom
      key={`${challengeId}:${identity.data.userId}`}
      challengeId={challengeId}
      userId={identity.data.userId}
      marked={marked}
      readOnly={readOnly}
    />
  );
}

/**
 * 채팅방 첫 화면에 필요한 데이터를 기다리는 동안 기본 헤더(뒤로가기)와 가운데 스피너만 보인다.
 * 연결이 오래 걸려도 나갈 수 있게 헤더는 남긴다.
 */
function ChatRoomLoading() {
  return (
    <>
      <ChatRoomHeader />
      <LoadingState label="채팅방을 불러오는 중" />
    </>
  );
}

/**
 * 페이지를 맨 아래로 내린다. 입력창이 화면 아래에 붙어(sticky) 있어서, 마지막 말풍선을 화면 끝에 맞추면
 * 입력창에 가려진다. 그래서 요소 기준(scrollIntoView)이 아니라 문서 끝까지 내린다.
 */
const scrollToBottom = () => {
  window.scrollTo({ top: document.documentElement.scrollHeight });
};

/** 같은 사람이 같은 날 바로 이어 보낸 메시지면 프로필·이름을 생략한다. */
const isContinued = (message: ChatMessage, prev: ChatMessage | undefined) =>
  !!prev &&
  prev.type === "USER" &&
  message.type === "USER" &&
  prev.sender?.userId === message.sender?.userId &&
  chatDateKey(prev.createdAt) === chatDateKey(message.createdAt);

/**
 * 채팅방(Figma "채팅" — 기본 채팅방). 날짜 구분선 · 받은/보낸 메시지 · 시스템 안내 · 입력창.
 * 메시지 목록은 role="log"라 새 메시지가 오면 스크린리더가 읽어 준다.
 */
function ChatRoom({
  challengeId,
  userId,
  marked,
  readOnly: requestedReadOnly,
}: {
  challengeId: number;
  userId: number;
  marked: Map<string, number>;
  readOnly?: ReadOnlyReason;
}) {
  const room = useChatRoom(challengeId);
  const queryClient = useQueryClient();
  const challenge = useChatChallenge(userId, String(challengeId));
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const update = () => setVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  const latestId = room.messages.at(-1)?.id;
  useEffect(() => {
    if (!visible || !room.initialLoaded || latestId === undefined) return;
    const key = `${userId}:${challengeId}`;
    if ((marked.get(key) ?? 0) >= latestId) return;
    marked.set(key, latestId);
    void markChatRead(challengeId, latestId)
      .catch(() => {
        if (marked.get(key) === latestId) marked.delete(key);
      })
      .finally(() => void queryClient.invalidateQueries({ queryKey: chatRoomsKey(userId) }));
  }, [visible, room.initialLoaded, latestId, userId, challengeId, marked, queryClient]);
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    const update = () => setToday(todayKst());
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, []);
  const readOnly =
    requestedReadOnly ??
    (challenge.data && today
      ? chatReadOnlyReason(challenge.data.myParticipationStatus, challenge.data.endDate, today)
      : undefined);
  const canSend =
    room.status === "connected" &&
    !!challenge.data &&
    today !== null &&
    !readOnly &&
    challenge.data.myParticipationStatus === "ACTIVE";
  const history = useStoryHistory<ChatReply>();
  const replyState = useStoryReply(
    room,
    (epoch) => {
      if (history.storyRef.current && epoch === history.epoch.current) history.close();
    },
    history.epoch,
  );
  const storyTrigger = useRef<HTMLButtonElement | null>(null);
  // 스토리와 프로필은 동시에 열리지 않아 현재 같은 history 키를 공유한다.
  const profileHistory = useStoryHistory<number>();
  const profileTrigger = useRef<HTMLButtonElement | null>(null);
  const openReply = (reply: ChatReply, button: HTMLButtonElement) => {
    if (!reply.certDate) return;
    storyTrigger.current = button;
    history.open(reply);
  };

  // 첫 화면: 챌린지 정보와 소켓 연결·첫 메시지 조회가 끝날 때까지(실패 포함) 스피너만 보이고,
  // 한 번 그린 뒤에는 재조회·재연결 중에도 화면을 유지한다.
  const socketSettled =
    room.status === "error" ||
    room.status === "disconnected" ||
    (room.status === "connected" && room.initialSettled);
  const [ready, setReady] = useState(false);
  if (!ready && socketSettled && !challenge.isPending) setReady(true);

  // 새 메시지가 아래에 붙을 때만 맨 아래로 내린다(이전 메시지를 불러올 때는 그대로).
  // 보내기에 실패하면 아래에 "재 전송" 버튼이 생겨 높이가 늘어나므로 그때도 내린다.
  // 첫 화면을 그린 직후에도 내린다.
  const lastId = room.messages.at(-1)?.id;
  const failedCount = room.pending.filter((item) => item.status === "failed").length;
  useEffect(() => {
    if (!history.storyRef.current) scrollToBottom();
  }, [ready, lastId, room.pending.length, failedCount, history.storyRef]);

  // 내가 보내면 바로 맨 아래로 내린다. 그려진 다음에 내려야 새 말풍선까지 보인다.
  const send = (text: string) => {
    if (
      !canSend ||
      !challenge.data ||
      chatReadOnlyReason(challenge.data.myParticipationStatus, challenge.data.endDate, todayKst())
    )
      return false;
    const sent = room.send(text);
    if (sent) requestAnimationFrame(scrollToBottom);
    return sent;
  };

  if (!ready) return <ChatRoomLoading />;

  const noMessages = room.messages.length === 0 && room.pending.length === 0;
  const empty = noMessages && room.status === "connected";
  // 다시 연결하는 중 메시지가 없으면 빈 화면 대신 스피너를 보인다.
  const connecting = noMessages && room.status === "connecting";

  return (
    <div className="bg-background-primary flex flex-1 flex-col">
      <ChatRoomHeader challenge={challenge.data} />
      <ConnectionNotice
        status={room.status}
        stalled={room.stalled}
        error={room.error}
        onReconnect={room.reconnect}
      />
      {room.status !== "connected" && <ChatDiagnosticsLine diagnostics={room.diagnostics} />}
      {challenge.isError && room.status === "connected" && (
        <p role="alert" className="text-body-sm text-fg-tertiary px-4 py-2">
          채팅 상태를 확인하지 못했어요.{" "}
          <button type="button" onClick={() => void challenge.refetch()} className="underline">
            다시 시도
          </button>
        </p>
      )}

      {connecting ? (
        <LoadingState label="채팅방에 연결하는 중" />
      ) : empty ? (
        <p className="text-body-lg font-body-normal text-fg-primary flex flex-1 items-center justify-center text-center">
          첫 인사를 나누고,
          <br />
          함께할 도전을 응원해 보세요!
        </p>
      ) : (
        <ol role="log" aria-label="채팅 메시지" className="flex flex-1 flex-col gap-6 px-4 py-4">
          {room.hasOlder && room.messages.length > 0 && (
            <li className="flex justify-center">
              <button
                type="button"
                onClick={() => void room.loadOlder()}
                disabled={room.loadingOlder}
                className="text-body-2xs text-fg-tertiary focus-visible:ring-line-focus rounded-4 underline focus-visible:ring-2 focus-visible:outline-none"
              >
                {room.loadingOlder ? <Spinner size={24} /> : "이전 메시지 더 보기"}
              </button>
            </li>
          )}
          {room.messages.map((message, index) => {
            const prev = room.messages[index - 1];
            const newDay = !prev || chatDateKey(prev.createdAt) !== chatDateKey(message.createdAt);
            const isMine = message.sender?.userId === userId;
            return (
              <Fragment key={message.id}>
                {newDay && <DateDivider createdAt={message.createdAt} />}
                {message.type === "SYSTEM" ? (
                  <SystemMessage message={message} />
                ) : isMine ? (
                  <OutgoingMessage message={message} onOpenReply={openReply} />
                ) : (
                  <IncomingMessage
                    message={message}
                    continued={isContinued(message, prev)}
                    onOpenReply={openReply}
                    onOpenMember={(targetId, button) => {
                      profileTrigger.current = button;
                      profileHistory.open(targetId);
                    }}
                  />
                )}
              </Fragment>
            );
          })}
          {room.pending.map((item) => (
            <PendingOutgoingMessage
              key={item.clientMessageId}
              item={item}
              onRetry={() => {
                if (
                  canSend &&
                  challenge.data &&
                  !chatReadOnlyReason(
                    challenge.data.myParticipationStatus,
                    challenge.data.endDate,
                    todayKst(),
                  )
                )
                  room.retry(item.clientMessageId);
              }}
              retryDisabled={!canSend}
            />
          ))}
        </ol>
      )}

      {readOnly ? (
        <ChatReadOnlyNotice reason={readOnly} />
      ) : (
        <ChatInput onSend={send} disabled={!canSend} />
      )}
      {history.story?.certDate && (
        <ChatReplyStory
          challengeId={challengeId}
          reply={history.story}
          date={history.story.certDate}
          room={room}
          replyState={replyState}
          readOnly={Boolean(readOnly)}
          onClose={history.close}
          restoreFocus={() => storyTrigger.current?.focus()}
        />
      )}
      {profileHistory.story !== null && (
        <MemberProfile
          viewerId={userId}
          challengeId={challengeId}
          targetId={profileHistory.story}
          onClose={profileHistory.close}
          restoreFocus={() => profileTrigger.current?.focus()}
        />
      )}
    </div>
  );
}

function ChatReplyStory({
  challengeId,
  reply,
  date,
  room,
  replyState,
  readOnly,
  onClose,
  restoreFocus,
}: {
  challengeId: number;
  reply: ChatReply;
  date: string;
  room: ReturnType<typeof useChatRoom>;
  replyState: ReturnType<typeof useStoryReply>;
  readOnly: boolean;
  onClose: () => void;
  restoreFocus: () => void;
}) {
  const feed = useCertificationFeed(String(challengeId), date, true);
  const challenge = useChallenge(String(challengeId));
  const [selectedId, setSelectedId] = useState(reply.certificationId);
  const busy = replyState.sentId !== null;
  const items = feed.data?.items ?? [];
  const selected = items.find((item) => item.certificationId === selectedId);
  const allowSending =
    !readOnly &&
    !challenge.isError &&
    challenge.data?.myParticipationStatus === "ACTIVE" &&
    challenge.data.status === "IN_PROGRESS" &&
    todayKst() <= challenge.data.endDate;
  return (
    <CertificationStory
      items={items}
      selectedId={selectedId}
      onSelect={setSelectedId}
      onClose={onClose}
      onRetryImage={() => void feed.refetch()}
      loading={feed.isFetching}
      failed={feed.isError}
      locked={busy}
      footer={
        (allowSending || busy) &&
        selected &&
        (selected.status === "APPROVED" || selected.status === "AUTO_APPROVED") ? (
          <StoryReplyForm
            key={selectedId}
            room={room}
            reply={replyState}
            certificationId={selectedId}
            allowSending={Boolean(allowSending)}
          />
        ) : null
      }
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        restoreFocus();
      }}
    />
  );
}

/** 연결이 끊겼거나 들어갈 수 없을 때만 위에 한 줄 안내를 띄운다(연결되면 숨김). */
function ConnectionNotice({
  status,
  stalled,
  error,
  onReconnect,
}: {
  status: ReturnType<typeof useChatRoom>["status"];
  stalled: boolean;
  error: { code: string; message: string } | null;
  onReconnect: () => void;
}) {
  if (status === "connected") return null;
  if (status === "error") {
    return (
      <p role="alert" className="text-body-2xs text-danger bg-surface-secondary px-4 py-2">
        {error?.message ?? "채팅에 연결할 수 없어요."}
        {error?.code === "UNAUTHENTICATED" && (
          <Link href="/login" className="ml-1 underline">
            로그인
          </Link>
        )}
        {/* 다시 연결해도 소용없는 에러라 자동 재연결을 멈춘 경우. 사용자가 눌러야 다시 시도한다 */}
        <button type="button" onClick={onReconnect} className="ml-1 underline">
          다시 연결
        </button>
      </p>
    );
  }
  if (status === "disconnected" && stalled) {
    // 자동 재연결은 계속하지만 오래 실패했으므로 사용자가 바로 다시 시도할 수 있게 한다
    return (
      <p role="status" className="text-body-2xs text-fg-tertiary bg-surface-secondary px-4 py-2">
        연결이 끊겼어요.
        <button type="button" onClick={onReconnect} className="ml-1 underline">
          다시 연결
        </button>
      </p>
    );
  }
  return (
    <p role="status" className="text-body-2xs text-fg-tertiary bg-surface-secondary px-4 py-2">
      {status === "connecting"
        ? "채팅에 연결하는 중이에요…"
        : "연결이 끊겨 다시 연결하는 중이에요…"}
    </p>
  );
}
