"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import { sendToApp } from "@/shared/native/bridge";
import { Button } from "@/shared/ui/button";
import { CopyIcon } from "@/shared/ui/icons";
import { Modal, ModalBody, ModalDescription, ModalTitle } from "@/shared/ui/modal";

import { buildShareContent } from "../../share-link";

type ChallengeCreatedDialogProps = {
  /** 개설 응답. 있으면 팝업이 열린다. */
  created: { challengeId: number; inviteCode: string } | undefined;
  title: string;
  visibility: "PUBLIC" | "PRIVATE";
  /** "내 챌린지 보기": 만든 챌린지 상세로 나간다 */
  onViewChallenge: () => void;
};

/**
 * 챌린지 개설 완료 팝업(Figma "Modal/Grapic" 5423:37426).
 * 완료 그래픽(80, Thumbnail Type=Done 5051:40635) · "챌린지 생성 완료!" · 설명 · 초대 코드와 복사 · [초대 링크 공유] · [내 챌린지 보기].
 * 바깥 누르기·Esc로 닫히지 않는다. 만들기 화면으로 돌아갈 일이 없어서 "내 챌린지 보기"로만 나간다.
 */
export default function ChallengeCreatedDialog({
  created,
  title,
  visibility,
  onViewChallenge,
}: ChallengeCreatedDialogProps) {
  const [copied, setCopied] = useState(false);

  // 복사 안내는 잠시 보여 주고 원래 라벨로 돌린다. 토스트가 없어 초대코드 라벨 자리에 띄운다.
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  if (!created) return null;
  const { challengeId, inviteCode } = created;

  const copyCode = () => {
    navigator.clipboard
      ?.writeText(inviteCode)
      .then(() => setCopied(true))
      .catch(() => undefined);
  };

  const share = () => {
    const content = buildShareContent({ id: challengeId, title, visibility }, inviteCode);
    if (!content) return;
    const { url, title: text } = content;
    if (sendToApp({ type: "SHARE", url, title: text })) return;
    if (navigator.share) {
      // 사용자가 공유 창을 닫아도 오류가 나므로 무시한다.
      navigator.share({ url, title: text }).catch(() => undefined);
      return;
    }
    navigator.clipboard?.writeText(`${text}\n${url}`).catch(() => undefined);
  };

  return (
    <Modal open onEscapeKeyDown={(event) => event.preventDefault()}>
      <ModalBody className="items-center gap-3">
        <Image src="/images/thumbnail-done.svg" alt="" width={80} height={80} />
        <div className="flex w-full flex-col gap-2 text-center">
          <ModalTitle>챌린지 생성 완료!</ModalTitle>
          <ModalDescription>
            초대링크를 공유해 친구와 함께 참여해보세요.
            <br />
            최소 {visibility === "PRIVATE" ? 2 : 3}명이 모이면 챌린지를 시작할 수 있어요
          </ModalDescription>
        </div>
        <div className="bg-surface-secondary rounded-12 flex w-full items-center justify-between gap-2 px-4 py-3">
          <div className="flex min-w-0 flex-1 flex-col">
            <span
              role="status"
              className={`text-body-xs font-body-normal ${copied ? "text-fg-brand" : "text-fg-tertiary"}`}
            >
              {copied ? "초대 코드를 복사했어요" : "초대코드"}
            </span>
            <span className="text-title-1 font-title text-fg-neutral truncate">{inviteCode}</span>
          </div>
          <button
            type="button"
            aria-label="초대 코드 복사"
            onClick={copyCode}
            className="text-icon-sub focus-visible:ring-line-focus rounded-4 shrink-0 focus-visible:ring-2 focus-visible:outline-none"
          >
            <CopyIcon aria-hidden className="size-6" />
          </button>
        </div>
      </ModalBody>
      <div className="flex flex-col gap-1 px-4 py-2">
        <Button fullWidth onClick={share}>
          초대 링크 공유
        </Button>
        <button
          type="button"
          onClick={onViewChallenge}
          className="text-body-lg font-body-normal text-fg-secondary rounded-8 hover:bg-surface-secondary focus-visible:ring-line-focus flex h-12 w-full shrink-0 items-center justify-center px-6 focus-visible:ring-2 focus-visible:outline-none"
        >
          내 챌린지 보기
        </button>
      </div>
    </Modal>
  );
}
