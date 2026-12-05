"use client";

import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";

import { CONNECTION_FAILED, useChatRoom } from "@/features/chat/use-chat-room";
import { Button } from "@/shared/ui/button";

export function useStoryReply(
  room: ReturnType<typeof useChatRoom>,
  onSent: (epoch: number) => void,
  epoch: React.RefObject<number>,
) {
  const [text, setText] = useState("");
  const [sentId, setSentId] = useState<string | null>(null);
  const sendingRef = useRef(false);
  const sentEpoch = useRef(0);
  const handleSent = useEffectEvent(onSent);
  const pending = room.pending.find((item) => item.clientMessageId === sentId);
  const acknowledged =
    sentId !== null && room.messages.some((message) => message.clientMessageId === sentId);

  useEffect(() => {
    if (acknowledged) {
      sendingRef.current = false;
      // 서버 확인을 받은 요청만 비워 다음 답장을 허용한다.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSentId(null);
      setText("");
      handleSent(sentEpoch.current);
    }
  }, [acknowledged]);

  return {
    text,
    setText,
    sentId,
    setSentId,
    sendingRef,
    pending,
    epochRef: epoch,
    sentEpochRef: sentEpoch,
  };
}

export function StoryReplyForm({
  certificationId,
  allowSending,
  room,
  reply,
}: {
  certificationId: number;
  allowSending: boolean;
  room: ReturnType<typeof useChatRoom>;
  reply: ReturnType<typeof useStoryReply>;
}) {
  const { text, setText, sentId, setSentId, sendingRef, pending, epochRef, sentEpochRef } = reply;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!allowSending || room.status !== "connected" || sendingRef.current) return;
    const id = room.sendTracked(text, certificationId);
    if (id) {
      sentEpochRef.current = epochRef.current;
      sendingRef.current = true;
      setSentId(id);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="bg-background-primary flex flex-col gap-2 px-4 pb-[calc(env(safe-area-inset-bottom)+16px)]"
    >
      <p className="text-body-xs text-fg-tertiary">답글은 팀 전체 채팅방에 공개됩니다.</p>
      <div className="flex gap-2">
        <input
          aria-label="인증 스토리 답글"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault();
          }}
          disabled={!allowSending || sentId !== null || room.status !== "connected"}
          maxLength={1000}
          placeholder="응원 메시지 보내기..."
          className="bg-surface-secondary rounded-12 text-body-md text-fg-primary min-w-0 flex-1 px-3"
        />
        <Button
          type="submit"
          size="md"
          disabled={!allowSending || sentId !== null || room.status !== "connected" || !text.trim()}
        >
          보내기
        </Button>
      </div>
      {room.status !== "connected" && !sentId && (
        <p role="status" className="text-body-xs text-fg-tertiary">
          {room.error?.message ?? "채팅에 연결하는 중이에요."}
        </p>
      )}
      {room.error?.code === CONNECTION_FAILED && (
        <Button type="button" size="sm" variant="outline" onClick={room.reconnect}>
          다시 연결
        </Button>
      )}
      {sentId && pending?.status !== "failed" && (
        <p role="status" className="text-body-xs text-fg-tertiary">
          답글을 전송하는 중이에요.
        </p>
      )}
      {sentId && pending?.status === "failed" && (
        <div role="alert" className="flex flex-wrap items-center gap-2">
          <span className="text-body-xs text-danger">
            {pending.errorMessage ?? "전송하지 못했어요."}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!allowSending || room.status !== "connected"}
            onClick={() => room.retry(sentId)}
          >
            재전송
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              room.discard(sentId);
              sendingRef.current = false;
              setSentId(null);
            }}
          >
            전송 취소
          </Button>
        </div>
      )}
    </form>
  );
}
