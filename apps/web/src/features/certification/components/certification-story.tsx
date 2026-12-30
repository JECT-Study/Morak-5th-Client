"use client";

import { Dialog } from "radix-ui";
import { useRef, useState, type ComponentProps, type ReactNode } from "react";

import AppHeader from "@/shared/layout/app-header";
import { cn } from "@/shared/lib/utils";
import { Avatar } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { ImageFillIcon } from "@/shared/ui/icons";
import { SkeletonImage } from "@/shared/ui/skeleton-image";

import { formatStoryTime } from "../story-time";
import type { CertificationFeedItem } from "../types";

type Props = {
  items: CertificationFeedItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  onClose: () => void;
  onRetryImage: () => void;
  onCloseAutoFocus: ComponentProps<typeof Dialog.Content>["onCloseAutoFocus"];
  footer?: ReactNode;
  loading?: boolean;
  failed?: boolean;
  locked?: boolean;
};

/** 서버가 허용한 같은 날짜의 인증만 순서대로 보여 준다. */
export default function CertificationStory({
  items,
  selectedId,
  onSelect,
  onClose,
  onRetryImage,
  onCloseAutoFocus,
  footer,
  loading = false,
  failed = false,
  locked = false,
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
          <AppHeader
            nested
            centered
            borderless
            title="인증 스토리"
            onBack={() => {
              onClose();
            }}
          />
          {item ? (
            <>
              {/* 사진을 넘기면 스크린 리더가 누구의 몇 번째 인증인지 읽는다. */}
              <p role="status" className="sr-only">
                {item.nickname ?? "알 수 없음"} 님의 인증, {items.length}개 중 {index + 1}번째
              </p>
              <div aria-hidden className="flex h-8.5 shrink-0 items-center gap-1 px-4">
                {items.map((entry, position) => (
                  <span
                    key={entry.certificationId}
                    className={cn(
                      "bg-surface-tertiary rounded-max h-1 min-w-0 flex-1",
                      position === index && "bg-surface-inverse",
                    )}
                  />
                ))}
              </div>
              <div className="flex shrink-0 items-center gap-2.5 p-4">
                <Avatar imageUrl={item.profileImageUrl} variant="chat" className="size-9" />
                <div className="min-w-0">
                  <p className="text-title-1 font-title text-fg-primary truncate">
                    {item.nickname ?? "알 수 없음"}
                  </p>
                  <p className="text-body-md font-body-normal text-fg-secondary">
                    {formatStoryTime(item.submittedAt)}
                  </p>
                </div>
              </div>
              {/* 시안의 사진 칸은 높이 460이고, 화면이 낮으면 남은 높이에 맞춰 줄인다. */}
              <div className="relative mx-4 mb-4 max-h-115 min-h-0 flex-1">
                <StoryImage
                  key={`${item.certificationId}:${item.imageUrl}`}
                  item={item}
                  onRetry={onRetryImage}
                />
                <PhotoStep
                  label="이전 인증"
                  disabled={locked || index === 0}
                  onStep={() => onSelect(items[index - 1].certificationId)}
                  className="rounded-l-12 left-0"
                />
                <PhotoStep
                  label="다음 인증"
                  disabled={locked || index === items.length - 1}
                  onStep={() => onSelect(items[index + 1].certificationId)}
                  className="rounded-r-12 right-0"
                />
              </div>
              {footer && <div className="mt-auto shrink-0">{footer}</div>}
            </>
          ) : loading ? (
            <p
              role="status"
              className="text-body-md text-fg-tertiary flex flex-1 items-center justify-center p-4 text-center"
            >
              인증을 불러오는 중이에요.
            </p>
          ) : failed ? (
            <div className="flex flex-col items-center gap-3 p-4">
              <p role="alert" className="text-body-md text-fg-tertiary">
                인증을 불러오지 못했어요. 권한과 연결 상태를 확인해 주세요.
              </p>
              <Button variant="outline" size="sm" onClick={onRetryImage}>
                다시 시도
              </Button>
            </div>
          ) : (
            <p className="text-body-md text-fg-tertiary p-4">인증을 더 이상 볼 수 없어요.</p>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * 사진의 왼쪽·오른쪽 절반을 덮는 보이지 않는 이동 버튼. 키보드 포커스가 오면 테두리를 보인다.
 * 답장을 입력하던 중에 누르면 키보드만 내리고 사진은 넘기지 않는다.
 */
function PhotoStep({
  label,
  disabled,
  onStep,
  className,
}: {
  label: string;
  disabled: boolean;
  onStep: () => void;
  className: string;
}) {
  // click이 올 때는 브라우저가 이미 포커스를 옮겼을 수 있어 누르는 순간에 확인한다.
  const typingField = useRef<HTMLElement | null>(null);
  return (
    <button
      type="button"
      aria-label={label}
      // disabled로 막으면 끝 사진에 닿는 순간 포커스를 잃어 키보드로 되돌아가기 어렵다.
      aria-disabled={disabled}
      onPointerDown={() => {
        const active = document.activeElement;
        typingField.current = active instanceof HTMLInputElement ? active : null;
      }}
      onPointerCancel={() => {
        typingField.current = null;
      }}
      onClick={() => {
        const field = typingField.current;
        typingField.current = null;
        if (field) field.blur();
        else if (!disabled) onStep();
      }}
      className={cn(
        "focus-visible:ring-line-focus absolute inset-y-0 w-1/2 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset",
        className,
      )}
    />
  );
}

function StoryImage({ item, onRetry }: { item: CertificationFeedItem; onRetry: () => void }) {
  const [attempt, setAttempt] = useState(0);
  return (
    <SkeletonImage
      key={attempt}
      src={item.imageUrl}
      alt={`${item.nickname ?? "팀원"}의 인증 사진`}
      className="rounded-12 bg-surface-secondary h-full w-full"
      fallback={
        <div className="text-fg-tertiary flex h-full w-full flex-col items-center justify-center gap-2">
          <ImageFillIcon aria-hidden className="text-icon-disabled size-[42px]" />
          <p>사진을 불러오지 못했어요.</p>
          <Button
            variant="outline"
            size="sm"
            // 사진 위를 덮는 이동 버튼보다 위에 둔다.
            className="relative z-10"
            onClick={() => {
              setAttempt((value) => value + 1);
              onRetry();
            }}
          >
            다시 시도
          </Button>
        </div>
      }
    />
  );
}
