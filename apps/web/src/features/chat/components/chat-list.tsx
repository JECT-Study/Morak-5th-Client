"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import LoginPrompt from "@/features/auth/components/login-prompt";
import { ApiError } from "@/shared/api/client";
import AppHeader from "@/shared/layout/app-header";
import { IconButton } from "@/shared/ui/icon-button";
import { Button } from "@/shared/ui/button";
import {
  ArrowLeftIcon,
  CloseFillIcon,
  ImageFillIcon,
  InfoFillIcon,
  SearchIcon,
} from "@/shared/ui/icons";
import { Skeleton } from "@/shared/ui/skeleton";
import { SkeletonImage } from "@/shared/ui/skeleton-image";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import type { ChatRoomItem, ChatRoomStatus } from "../chat-api";
import { chatDateKey, formatChatTime, formatUnreadCount } from "../format";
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
        <ArrowLeftIcon aria-hidden />
      </IconButton>
      <div className="bg-surface-secondary rounded-12 flex h-11 min-w-0 flex-1 items-center gap-2 pr-1 pl-3">
        <SearchIcon aria-hidden className="text-icon-disabled size-5 shrink-0" />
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
            <CloseFillIcon aria-hidden className="text-icon-sub" />
          </button>
        )}
      </div>
    </header>
  ) : (
    <AppHeader
      title="채팅"
      suffixAction={
        <IconButton aria-label="채팅방 검색" size="lg" onClick={() => setSearching(true)}>
          <SearchIcon aria-hidden />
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
            <ul className="flex flex-col gap-2 pt-4">
              {rooms.map((room) => (
                <ChatRow key={room.challengeId} room={room} />
              ))}
            </ul>
          )
        ) : (
          <Tabs
            value={status}
            onValueChange={(value) => setStatus(value as ChatRoomStatus)}
            className="flex flex-col gap-6"
          >
            <TabsList aria-label="채팅 상태" className="gap-2 border-0 pt-2">
              <TabsTrigger
                value="ONGOING"
                className="bg-surface-secondary text-fg-secondary text-title-0 font-title rounded-max data-[state=active]:bg-surface-brand data-[state=active]:text-fg-inverse data-[state=active]:font-title m-0 h-[34px] flex-none border-0 px-3"
              >
                진행중 {ongoingCount}
              </TabsTrigger>
              <TabsTrigger
                value="ENDED"
                className="bg-surface-secondary text-fg-secondary text-title-0 font-title rounded-max data-[state=active]:bg-surface-brand data-[state=active]:text-fg-inverse data-[state=active]:font-title m-0 h-[34px] flex-none border-0 px-3"
              >
                종료 {endedCount}
              </TabsTrigger>
            </TabsList>
            <TabsContent value={status} className="flex flex-col gap-3">
              {status === "ONGOING" && (
                <div className="bg-surface-secondary rounded-12 text-body-sm text-fg-secondary flex items-center gap-2 p-4">
                  <InfoFillIcon aria-hidden className="text-icon-sub shrink-0" />
                  <div className="flex flex-col gap-0.5">
                    <p className="font-title">채팅방 챌린지 관련사항</p>
                    <p className="font-body-normal break-keep">
                      채팅방은 챌린지 참여 확정 후 생성됩니다. 보증금 납부 대기 상태 중에는 표시되지
                      않습니다.
                    </p>
                  </div>
                </div>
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
        className="flex h-[84px] items-center gap-3"
      >
        <SkeletonImage
          src={room.coverImageUrl}
          className="rounded-16 bg-surface-tertiary size-14"
          fallback={
            <span className="text-icon-disabled absolute inset-0 flex items-center justify-center">
              <ImageFillIcon aria-hidden />
            </span>
          }
        />
        <div className="flex min-w-0 flex-1 gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-col gap-0.5">
              <div className="text-title-0 flex gap-1">
                <p className="font-title text-fg-neutral min-w-0 truncate">{room.title}</p>
                <span className="font-label-normal text-fg-tertiary shrink-0">
                  {room.memberCount}
                  <span className="sr-only">명</span>
                </span>
              </div>
              {lastMessage && (
                <p className="text-body-sm font-body-normal text-fg-secondary truncate">
                  {lastMessage.content}
                </p>
              )}
            </div>
            <p className="text-body-xs font-body-normal text-fg-secondary">
              {room.durationDays}일 챌린지 · {room.visibility === "PRIVATE" ? "비공개" : "공개"}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            {timestamp && (
              <span className="text-body-xs font-body-normal text-fg-secondary">{timestamp}</span>
            )}
            {room.unreadCount > 0 && (
              <span
                aria-label={`읽지 않은 메시지 ${room.unreadCount}개`}
                className="bg-surface-brand text-fg-inverse text-label-sm font-title rounded-max flex h-[18px] min-w-[18px] items-center justify-center px-1"
              >
                {formatUnreadCount(room.unreadCount)}
              </span>
            )}
          </div>
        </div>
      </Link>
    </li>
  );
}
