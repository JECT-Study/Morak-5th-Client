"use client";

import { ChevronLeft, Image as ImageIcon, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import LoginPrompt from "@/features/auth/components/login-prompt";
import { ApiError } from "@/shared/api/client";
import { cn } from "@/shared/lib/utils";
import AppHeader from "@/shared/layout/app-header";
import { IconButton } from "@/shared/ui/icon-button";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import type { ChatRoomItem, ChatRoomStatus } from "../chat-api";
import { chatDateKey, formatChatTime } from "../format";
import { shouldDelayChatSearch } from "../search";
import { useChatIdentity, useChatList } from "../use-chat-list";
import { todayKst } from "@/shared/lib/date";

export default function ChatList() {
  const [status, setStatus] = useState<ChatRoomStatus>("ONGOING");
  const [searching, setSearching] = useState(false);
  const [input, setInput] = useState("");
  const [isComposing, setIsComposing] = useState(false);
  const [keyword, setKeyword] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (shouldDelayChatSearch(input, isComposing)) return;
    const timer = setTimeout(() => setKeyword(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input, isComposing]);
  // 탭바가 이미 계정을 확인 중이므로 같은 요청을 다시 시작하지 않는다.
  const identity = useChatIdentity(false);
  const userId = !identity.isFetching && !identity.isError ? identity.data?.userId : undefined;
  const list = useChatList(userId, status, searching ? keyword : "", searching);
  const error = identity.error ?? list.error;

  const header = searching ? (
    <header className="bg-background-primary sticky top-0 z-10 flex items-center gap-2 pt-[var(--safe-area-top)] pr-4 pl-1">
      <IconButton
        aria-label="검색 닫기"
        size="lg"
        onClick={() => {
          setIsComposing(false);
          setSearching(false);
          setInput("");
          setKeyword("");
        }}
      >
        <ChevronLeft aria-hidden />
      </IconButton>
      <div className="bg-surface-secondary rounded-12 flex h-11 min-w-0 flex-1 items-center gap-2 pr-1 pl-3">
        <Search aria-hidden className="text-fg-tertiary size-5 shrink-0" />
        <input
          ref={inputRef}
          autoFocus
          aria-label="채팅방 검색"
          placeholder="채팅방 검색"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onCompositionStart={() => {
            setIsComposing(true);
          }}
          onCompositionEnd={(event) => {
            setIsComposing(false);
            setInput(event.currentTarget.value);
          }}
          className="text-body-lg text-fg-primary caret-surface-brand min-w-0 flex-1 bg-transparent outline-none"
        />
        {input && (
          <button
            type="button"
            aria-label="검색어 지우기"
            className="flex size-11 shrink-0 items-center justify-center"
            onClick={() => {
              setIsComposing(false);
              setInput("");
              setKeyword("");
              inputRef.current?.focus();
            }}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="text-fg-tertiary size-5"
            >
              <path
                fillRule="evenodd"
                d="M10 1.667a8.333 8.333 0 1 0 0 16.666 8.333 8.333 0 0 0 0-16.666ZM7.058 7.058a.625.625 0 0 1 .884 0L10 9.116l2.058-2.058a.625.625 0 1 1 .884.884L10.884 10l2.058 2.058a.625.625 0 0 1-.884.884L10 10.884l-2.058 2.058a.625.625 0 0 1-.884-.884L9.116 10 7.058 7.942a.625.625 0 0 1 0-.884Z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        )}
      </div>
    </header>
  ) : (
    <AppHeader
      title="채팅"
      suffixAction={
        <IconButton aria-label="채팅방 검색" size="lg" onClick={() => setSearching(true)}>
          <Search aria-hidden />
        </IconButton>
      }
    />
  );

  let content;
  if (error instanceof ApiError && error.status === 401) {
    content = <LoginPrompt message="로그인하고 팀 채팅을 확인해 보세요." />;
  } else if (error) {
    content = (
      <div className="flex flex-col items-center gap-4 px-4 py-16">
        <p className="text-body-md text-fg-tertiary">정보를 불러오지 못했어요.</p>
        <Button
          variant="outline"
          size="md"
          onClick={() => void (identity.isError ? identity.refetch() : list.refetch())}
        >
          다시 시도
        </Button>
      </div>
    );
  } else if (identity.isFetching || userId === undefined || list.isPending || !list.data) {
    content = (
      <div
        aria-busy="true"
        aria-label="채팅 목록을 불러오는 중"
        className="flex flex-col gap-2 px-4"
      >
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} className="rounded-20 h-[84px]" />
        ))}
      </div>
    );
  } else {
    const { rooms, ongoingCount, endedCount } = list.data;
    content = (
      <main className="flex flex-col gap-4 px-4 pb-6">
        {searching ? (
          rooms.length === 0 ? (
            <p className="text-body-sm text-fg-tertiary px-1 py-6 text-center">
              검색 결과가 없어요.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {rooms.map((room) => (
                <ChatRow key={room.challengeId} room={room} />
              ))}
            </ul>
          )
        ) : (
          <Tabs
            value={status}
            onValueChange={(value) => setStatus(value as ChatRoomStatus)}
            className="flex flex-col gap-4"
          >
            <TabsList aria-label="채팅 상태" className="gap-2 border-0">
              <TabsTrigger
                value="ONGOING"
                className="bg-surface-secondary text-label-md rounded-16 data-[state=active]:bg-surface-brand data-[state=active]:text-fg-inverse m-0 h-8 flex-none border-0 px-3"
              >
                진행중 {ongoingCount}
              </TabsTrigger>
              <TabsTrigger
                value="ENDED"
                className="bg-surface-secondary text-label-md rounded-16 data-[state=active]:bg-surface-brand data-[state=active]:text-fg-inverse m-0 h-8 flex-none border-0 px-3"
              >
                종료 {endedCount}
              </TabsTrigger>
            </TabsList>
            <TabsContent value={status} className="flex flex-col gap-4">
              {status === "ONGOING" && (
                <p className="text-label-sm text-fg-tertiary bg-surface-secondary rounded-12 px-4 py-3">
                  채팅방은 챌린지 참여가 확정된 뒤 열려요. 승인을 기다리는 동안에는 보이지 않아요.
                </p>
              )}
              {rooms.length === 0 ? (
                <p className="text-body-sm text-fg-tertiary px-1 py-6 text-center">
                  {status === "ONGOING"
                    ? "참여 중인 챌린지 채팅이 없어요."
                    : "종료된 챌린지 채팅이 없어요."}
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {rooms.map((room) => (
                    <ChatRow key={room.challengeId} room={room} />
                  ))}
                </ul>
              )}
            </TabsContent>
          </Tabs>
        )}
      </main>
    );
  }
  return (
    <>
      {header}
      {content}
    </>
  );
}

function ChatRow({ room }: { room: ChatRoomItem }) {
  const { lastMessage } = room;
  const days = room.durationDays;
  const duration = days % 7 === 0 ? `${days / 7}주 (${days}일)` : `${days}일`;
  const timestamp =
    lastMessage &&
    (chatDateKey(lastMessage.createdAt) === todayKst()
      ? formatChatTime(lastMessage.createdAt)
      : new Date(lastMessage.createdAt).toLocaleDateString("ko-KR", {
          timeZone: "Asia/Seoul",
          month: "numeric",
          day: "numeric",
        }));
  return (
    <li>
      <Link
        href={`/challenges/${room.challengeId}/chat`}
        className="bg-surface-primary rounded-20 flex items-center gap-3 p-3"
      >
        <div
          className={cn(
            "flex min-w-0 flex-1 items-center gap-3",
            room.status === "ENDED" && "opacity-60",
          )}
        >
          <div className="rounded-12 bg-surface-secondary relative size-15 shrink-0 overflow-hidden">
            {room.coverImageUrl ? (
              <Image
                src={room.coverImageUrl}
                alt=""
                fill
                sizes="60px"
                unoptimized
                className="object-cover"
              />
            ) : (
              <span className="text-fg-disabled absolute inset-0 flex items-center justify-center">
                <ImageIcon aria-hidden className="size-5" />
              </span>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-center gap-2">
              <p className="text-label-md font-label-strong text-fg-primary min-w-0 flex-1 truncate">
                {room.title}
              </p>
              {timestamp && (
                <span className="text-label-xs text-fg-tertiary shrink-0">{timestamp}</span>
              )}
            </div>
            <p className="text-label-xs text-fg-tertiary">
              {duration} · {room.memberCount}명 ·{" "}
              {room.visibility === "PRIVATE" ? "비공개" : "공개"}
            </p>
            {lastMessage && (
              <p className="text-body-sm text-fg-secondary truncate">{lastMessage.content}</p>
            )}
          </div>
        </div>
        {room.unreadCount > 0 && (
          <span
            aria-label={`읽지 않은 메시지 ${room.unreadCount}개`}
            className="bg-surface-brand text-fg-inverse text-label-xs rounded-max shrink-0 px-2 py-1"
          >
            {room.unreadCount > 999 ? "999+" : room.unreadCount}
          </span>
        )}
      </Link>
    </li>
  );
}
