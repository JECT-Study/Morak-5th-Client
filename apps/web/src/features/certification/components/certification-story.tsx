"use client";

import { ChevronLeft, ChevronRight, ImageOff, UserRound } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState, type ComponentProps } from "react";

import AppHeader from "@/shared/layout/app-header";
import { cn } from "@/shared/lib/utils";
import { IconButton } from "@/shared/ui/icon-button";
import { Button } from "@/shared/ui/button";

import type { CertificationFeedItem } from "../types";

type Props = {
  items: CertificationFeedItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  onClose: () => void;
  onRetryImage: () => void;
  onCloseAutoFocus: ComponentProps<typeof Dialog.Content>["onCloseAutoFocus"];
};

/** 서버가 허용한 같은 날짜의 인증만 순서대로 보여 준다. */
export default function CertificationStory({
  items,
  selectedId,
  onSelect,
  onClose,
  onRetryImage,
  onCloseAutoFocus,
}: Props) {
  const index = items.findIndex((item) => item.certificationId === selectedId);
  const item = items[index];
  return (
    <Dialog.Root open={selectedId !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="bg-surface-inverse/60 fixed inset-0 z-40" />
        <Dialog.Content
          onCloseAutoFocus={onCloseAutoFocus}
          className="bg-background-primary max-w-app fixed inset-0 z-50 mx-auto flex flex-col outline-none"
        >
          <Dialog.Title className="sr-only">인증 스토리</Dialog.Title>
          <Dialog.Description className="sr-only">
            같은 날짜의 인증 사진을 앞뒤로 볼 수 있어요.
          </Dialog.Description>
          <AppHeader nested centered title="인증 스토리" onBack={onClose} />
          {item ? (
            <>
              <div aria-label={`${index + 1} / ${items.length}`} className="flex gap-1 px-4 py-2">
                {items.map((entry, position) => (
                  <span
                    key={entry.certificationId}
                    aria-hidden
                    className={cn(
                      "bg-surface-tertiary h-0.5 min-w-0 flex-1",
                      position === index && "bg-surface-inverse",
                    )}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2 px-4 py-3">
                <span className="bg-surface-secondary text-fg-tertiary flex size-9 items-center justify-center overflow-hidden rounded-full">
                  {item.profileImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.profileImageUrl} alt="" className="size-full object-cover" />
                  ) : (
                    <UserRound aria-hidden className="size-5" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-label-md font-label-strong text-fg-primary truncate">
                    {item.nickname ?? "알 수 없음"}
                  </p>
                  <p className="text-label-xs text-fg-tertiary">
                    {new Intl.DateTimeFormat("ko-KR", {
                      timeZone: "Asia/Seoul",
                      hour: "2-digit",
                      minute: "2-digit",
                      hourCycle: "h23",
                    }).format(new Date(item.submittedAt))}
                  </p>
                </div>
              </div>
              <div className="relative flex min-h-0 flex-1 items-center px-4 pb-4">
                <StoryImage
                  key={`${item.certificationId}:${item.imageUrl}`}
                  item={item}
                  onRetry={onRetryImage}
                />
                <IconButton
                  aria-label="이전 인증"
                  disabled={index === 0}
                  onClick={() => onSelect(items[index - 1].certificationId)}
                  className="bg-surface-primary/80 absolute left-4"
                >
                  <ChevronLeft aria-hidden />
                </IconButton>
                <IconButton
                  aria-label="다음 인증"
                  disabled={index === items.length - 1}
                  onClick={() => onSelect(items[index + 1].certificationId)}
                  className="bg-surface-primary/80 absolute right-4"
                >
                  <ChevronRight aria-hidden />
                </IconButton>
              </div>
            </>
          ) : (
            <p className="text-body-md text-fg-tertiary p-4">인증을 더 이상 볼 수 없어요.</p>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function StoryImage({ item, onRetry }: { item: CertificationFeedItem; onRetry: () => void }) {
  const [failed, setFailed] = useState(false);
  if (!item.imageUrl || failed)
    return (
      <div className="bg-surface-secondary text-fg-tertiary rounded-12 flex h-full w-full flex-col items-center justify-center gap-2">
        <ImageOff aria-hidden />
        <p>사진을 불러오지 못했어요.</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setFailed(false);
            onRetry();
          }}
        >
          다시 시도
        </Button>
      </div>
    );
  return (
    // 서명 URL은 최적화하지 않는다.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={item.imageUrl}
      alt={`${item.nickname ?? "팀원"}의 인증 사진`}
      onError={() => setFailed(true)}
      className="bg-surface-secondary rounded-12 max-h-full w-full object-contain"
    />
  );
}
