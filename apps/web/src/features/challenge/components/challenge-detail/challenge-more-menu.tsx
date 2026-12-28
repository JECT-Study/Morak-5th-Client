"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import type { ComponentProps, ComponentType } from "react";

import { sendToApp } from "@/shared/native/bridge";
import { cn } from "@/shared/lib/utils";
import { IconButton } from "@/shared/ui/icon-button";
import {
  ChatIcon,
  CheckCircleIcon,
  MoreIcon,
  ProfileAddIcon,
  SettingIcon,
  ShareIcon,
} from "@/shared/ui/icons";

import { useParticipationRequests } from "@/features/participation-request/use-participation-requests";

import { getInviteCode } from "../../invite-code";
import { buildShareContent } from "../../share-link";
import { useChallenge } from "../../use-challenge";
import { useMyRole } from "../../use-my-role";

/**
 * 챌린지 상세 헤더의 더보기(⋯) 메뉴. Figma "참고 · 방장 더보기 메뉴".
 * - 공통: 채팅방 이동(참여 확정된 사람만), 공유하기
 * - 관리자 메뉴: 방장에게만 보인다.
 * - 참여 신청 관리 옆에는 대기 건수 배지를 붙인다(0건이면 배지만 숨김).
 * TODO: 인증 관리 대기 건수 배지는 인증 API가 생기면 붙인다.
 */
export default function ChallengeMoreMenu() {
  const { id } = useParams<{ id: string }>();
  const { data: challenge } = useChallenge(id);
  const myStatus = challenge?.myParticipationStatus ?? null;
  const { data: myRole } = useMyRole(id, myStatus !== null);
  const isHost = myRole === "HOST";
  // 인증 판정은 방장·부방장 둘 다 한다(위키 5.10). 참여 신청 관리·설정은 방장만.
  const canJudge = isHost || myRole === "DEPUTY";
  // 무효 신청도 방장이 확인해야 해서 대기 건수에 넣는다.
  const { data: pendingRequests } = useParticipationRequests(id, "PENDING", isHost);
  const pendingCount = pendingRequests?.items.length ?? 0;

  if (!challenge) return null;

  // 초대 코드를 알면 초대 링크·코드를, 모르는 공개 챌린지는 상세 링크를 공유한다(위키 D-50).
  // 코드를 모르는 비공개 챌린지는 링크로 들어올 방법이 없어 공유할 수 없다.
  const shareContent = buildShareContent(challenge, getInviteCode(String(challenge.id)));

  const share = () => {
    if (!shareContent) return;
    const { url, title } = shareContent;
    if (sendToApp({ type: "SHARE", url, title })) return;
    if (navigator.share) {
      // 사용자가 공유 창을 닫아도 오류가 나므로 무시한다.
      navigator.share({ url, title }).catch(() => undefined);
      return;
    }
    // TODO: 토스트가 생기면 "링크를 복사했어요"를 띄운다.
    navigator.clipboard?.writeText(`${title}\n${url}`).catch(() => undefined);
  };

  return (
    <>
      {myStatus === "ACTIVE" && (
        <IconButton asChild aria-label="채팅방 이동">
          <Link href={`/challenges/${id}/chat`}>
            <ChatIcon aria-hidden />
          </Link>
        </IconButton>
      )}
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger asChild>
          <IconButton aria-label="더보기">
            <MoreIcon aria-hidden />
          </IconButton>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={4}
            // 누른 버튼 쪽(Radix가 계산한 transform-origin)에서 펼쳐진다.
            className="bg-surface-primary border-line-subtle rounded-16 shadow-raised motion-safe:data-[state=open]:animate-dropdown-in motion-safe:data-[state=closed]:animate-dropdown-out z-20 flex w-[216px] origin-(--radix-dropdown-menu-content-transform-origin) flex-col border px-4 py-2"
          >
            {myStatus === "ACTIVE" && (
              <MenuLink icon={ChatIcon} href={`/challenges/${id}/chat`}>
                채팅방 이동
              </MenuLink>
            )}
            <MenuItem icon={ShareIcon} onSelect={share} disabled={!shareContent}>
              공유하기
            </MenuItem>
            {canJudge && (
              <DropdownMenu.Group>
                <DropdownMenu.Label className="text-label-xs font-label-normal text-fg-tertiary">
                  관리자 메뉴
                </DropdownMenu.Label>
                {isHost && (
                  <>
                    {/* TODO: 챌린지 설정 화면이 정해지면 연결한다 */}
                    <MenuItem icon={SettingIcon} disabled>
                      챌린지 설정
                    </MenuItem>
                    <MenuLink
                      icon={ProfileAddIcon}
                      href={`/challenges/${id}/manage/requests`}
                      count={pendingCount}
                    >
                      참여 신청 관리
                    </MenuLink>
                  </>
                )}
                <MenuLink icon={CheckCircleIcon} href={`/challenges/${id}/manage/certifications`}>
                  인증 관리
                </MenuLink>
              </DropdownMenu.Group>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </>
  );
}

/** 메뉴 한 줄: 왼쪽 아이콘 24 + 글자. 좌우 8, 위아래 12, 간격 12 */
const ROW_CLASS = cn(
  "text-body-md font-body-normal text-fg-primary flex items-center gap-3 rounded-8 px-2 py-3 outline-none",
  "data-[highlighted]:bg-surface-secondary data-[disabled]:text-fg-disabled",
  "[&_svg]:text-icon-default data-[disabled]:[&_svg]:text-icon-disabled [&_svg]:size-6 [&_svg]:shrink-0",
);

type RowProps = { icon: ComponentType<ComponentProps<"svg">>; children: string };

function MenuItem({
  icon: Icon,
  children,
  ...props
}: RowProps & Omit<ComponentProps<typeof DropdownMenu.Item>, "children">) {
  return (
    <DropdownMenu.Item className={ROW_CLASS} {...props}>
      <Icon aria-hidden />
      {children}
    </DropdownMenu.Item>
  );
}

/** count가 1 이상이면 오른쪽에 건수 배지를 붙인다(0건이면 배지만 숨김). */
function MenuLink({
  icon: Icon,
  children,
  href,
  count = 0,
}: RowProps & { href: string; count?: number }) {
  return (
    <DropdownMenu.Item asChild className={ROW_CLASS}>
      <Link href={href}>
        <Icon aria-hidden />
        <span className="flex-1">{children}</span>
        {count > 0 && (
          <span
            aria-label={`대기 ${count}건`}
            className="text-label-xs flex size-5 shrink-0 items-center justify-center rounded-full bg-[rgba(255,122,82,0.8)] text-white"
          >
            {count}
          </span>
        )}
      </Link>
    </DropdownMenu.Item>
  );
}
