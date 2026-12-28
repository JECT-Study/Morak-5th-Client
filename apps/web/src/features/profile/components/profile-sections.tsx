"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

import { Avatar } from "@/shared/ui/avatar";
import { ArrowUpRightIcon, HeartIcon, InfoIcon, LinkIcon, MedalStarIcon } from "@/shared/ui/icons";

import { INTERESTS } from "@/features/onboarding/profile";

import type { UserProfile } from "../types";
import type { MedalItem, MyRecords } from "@/features/records/types";

/**
 * 프로필 화면 조각(위키 6.2·6.5·6.6). 마이페이지와 (나중에) 타인 프로필이 같이 쓴다.
 * 순서: 프로필 → 모락이·개인 인증률 → 누적 완주·중도 실패 → 메달
 */

const INTEREST_LABEL = Object.fromEntries(INTERESTS.map(({ value, label }) => [value, label]));

/** 프로필 사진(시안 108px, 모서리 40). 사진이 없으면 기본 프로필 그림을 보인다. */
export function ProfileAvatar({ imageUrl }: { imageUrl: string | null }) {
  return (
    <Avatar
      imageUrl={imageUrl}
      className="size-[108px] !rounded-[40px]"
      iconClassName="size-[38px]"
    />
  );
}

/**
 * 사진·닉네임·한 줄 소개·링크·관심 분야. 소개·링크는 입력한 경우에만 보인다.
 * action은 본인 화면의 "정보 수정"처럼 프로필 맨 아래에 붙일 버튼이다(타인 프로필은 없음).
 * avatar를 넘기면 사진 자리에 대신 보인다(본인 화면의 사진 변경 버튼).
 */
export function ProfileHeader({
  profile,
  action,
  avatar,
}: {
  profile: UserProfile;
  action?: ReactNode;
  avatar?: ReactNode;
}) {
  return (
    <section aria-label="프로필" className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        {avatar ?? <ProfileAvatar imageUrl={profile.profileImageUrl} />}
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-title-2 font-title text-fg-primary truncate">{profile.nickname}</p>
          {profile.bio && (
            <p className="text-body-sm font-body-normal text-fg-secondary break-keep">
              {profile.bio}
            </p>
          )}
        </div>
      </div>
      {(profile.profileLinkUrl || profile.interests.length > 0) && (
        <div className="bg-surface-secondary rounded-12 text-body-sm font-body-normal text-fg-secondary flex flex-col gap-3 px-4 py-3">
          {profile.profileLinkUrl && (
            <a
              href={profile.profileLinkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-w-0 items-center gap-1"
            >
              <LinkIcon aria-hidden className="text-icon-sub size-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate">{profile.profileLinkUrl}</span>
              <ArrowUpRightIcon aria-hidden className="text-icon-sub shrink-0" />
            </a>
          )}
          {profile.interests.length > 0 && (
            <dl className="flex items-start gap-2">
              <dt className="flex shrink-0 items-center gap-1">
                <HeartIcon aria-hidden className="text-icon-sub size-4" />
                관심 분야
                <span aria-hidden className="ml-1">
                  |
                </span>
              </dt>
              <dd className="min-w-0 break-keep">
                {profile.interests
                  .map((interest) => INTEREST_LABEL[interest] ?? interest)
                  .join(" · ")}
              </dd>
            </dl>
          )}
        </div>
      )}
      {action}
    </section>
  );
}

const RATE_DESCRIPTION =
  "개인 인증률은 내가 해야 했던 인증 중 승인된 인증의 비율이에요. 사진을 제출하지 않은 날도 포함하며, 인증 의무가 면제된 날은 제외해요. 팀 달성률과는 달라요.";
const COUNT_DESCRIPTION =
  "완주는 퇴장 없이 예정 기간까지 참여한 챌린지, 중도 실패는 인증 실패가 쌓여 퇴장한 챌린지예요. 인원 부족으로 조기 종료된 챌린지는 세지 않아요.";

/**
 * 모락이 + 개인 인증률, 누적 완주·중도 실패(위키 6.5). 단계는 서버 값 그대로 쓴다.
 * 인증 기록이 없으면 0%·1단계 대신 "인증 기록 없음"과 기본 모락이를 보여 준다.
 * TODO: 모락이 단계별 이미지가 나오면 단계마다 바꾼다. 지금은 기본 모락이 하나다.
 */
export function RecordSection({ profile }: { profile: MyRecords }) {
  const hasRecord = profile.hasCertificationRecord && profile.certificationRate !== null;

  return (
    <section aria-label="인증 기록" className="flex flex-col gap-3">
      <div className="bg-surface-secondary rounded-16 flex items-center gap-4 overflow-hidden p-4">
        {/* 불꽃 모락이(86px)와 번짐이 한 그림(233×144)이라, 모락이 자리만 차지하고 번짐은 상자 안에서 흘린다. */}
        <div className="relative size-[86px] shrink-0">
          <Image
            src="/images/chat-profile-flame.svg"
            alt=""
            width={233}
            height={144}
            className="absolute top-0 left-[-73px] max-w-none"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <LabelWithInfo label="개인 인증률" description={RATE_DESCRIPTION} />
          {hasRecord ? (
            <>
              <p className="text-title-3 font-title text-fg-brand-strong">
                {profile.certificationRate}%
              </p>
              {profile.morakiStage !== null && (
                <p className="text-label-sm font-label-normal text-fg-tertiary">
                  모락이 {profile.morakiStage}단계
                </p>
              )}
            </>
          ) : (
            <>
              <p className="text-title-1 font-title text-fg-primary">인증 기록 없음</p>
              <p className="text-label-sm font-label-normal text-fg-tertiary break-keep">
                챌린지에 참여하고 모락이를 활성화해 보세요!
              </p>
            </>
          )}
        </div>
      </div>

      <div className="bg-surface-secondary rounded-16 flex flex-col gap-2 p-4">
        <LabelWithInfo label="챌린지 기록" description={COUNT_DESCRIPTION} />
        <dl className="flex gap-3">
          <CountItem label="누적 완주" value={profile.completedCount} />
          <CountItem label="중도 실패" value={profile.midwayFailCount} />
        </dl>
      </div>
    </section>
  );
}

const MEDAL_SLOTS = 3;

/** 획득한 메달 3자리(위키 6.6). 남는 자리는 잠긴 메달로 채우고, 하나도 없으면 안내를 보인다. */
export function MedalSection({ medals: allMedals }: { medals: MedalItem[] }) {
  const medals = allMedals.slice(0, MEDAL_SLOTS);
  return (
    <section aria-labelledby="medal-title" className="flex flex-col gap-2">
      <h2 id="medal-title" className="text-title-1 font-title text-fg-primary">
        메달
      </h2>
      {medals.length === 0 ? (
        <div className="text-fg-secondary flex flex-col items-center gap-2 py-3">
          <MedalStarIcon aria-hidden />
          <p className="text-body-sm font-body-strong text-center break-keep">
            아직 획득한 메달이 없어요. 첫 챌린지를 완주하고 첫 메달을 받아보세요!
          </p>
        </div>
      ) : (
        // TODO: 메달 상세 화면이 정해지면 "메달 상세보기"를 붙인다.
        <ul className="grid grid-cols-3 gap-2">
          {medals.map((medal) => (
            <li key={medal.code} className="flex flex-col items-center gap-2">
              <div className="bg-surface-tertiary rounded-32 flex size-24 items-center justify-center">
                {medal.iconUrl && (
                  <Image src={medal.iconUrl} alt="" width={80} height={80} unoptimized />
                )}
              </div>
              <span className="text-body-lg font-body-normal text-fg-secondary text-center break-keep">
                {medal.name}
              </span>
            </li>
          ))}
          {Array.from({ length: MEDAL_SLOTS - medals.length }, (_, index) => (
            <li key={index} className="flex flex-col items-center gap-2">
              <div className="bg-surface-tertiary rounded-32 flex size-24 items-center justify-center">
                <Image src="/images/chat-profile-lock.svg" alt="" width={34} height={34} />
              </div>
              <span aria-hidden className="text-body-lg font-body-normal text-fg-disabled">
                ???
              </span>
              <span className="sr-only">잠긴 메달</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CountItem({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-surface-primary rounded-12 flex flex-1 flex-col gap-0.5 p-3">
      <dt className="text-label-sm font-label-normal text-fg-tertiary">{label}</dt>
      <dd className="text-title-2 font-title text-fg-primary">{value}회</dd>
    </div>
  );
}

/** 제목 옆 설명 아이콘. 누르면 아래에 설명을 펼친다. */
function LabelWithInfo({ label, description }: { label: string; description: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1">
        <span className="text-label-md font-label-normal text-fg-secondary">{label}</span>
        <button
          type="button"
          aria-label={`${label} 설명`}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="text-fg-tertiary focus-visible:ring-line-focus rounded-max flex size-6 items-center justify-center focus-visible:ring-2 focus-visible:outline-none"
        >
          <InfoIcon aria-hidden className="text-icon-sub size-4" />
        </button>
      </div>
      {open && (
        <p className="text-body-2xs font-body-normal text-fg-tertiary break-keep">{description}</p>
      )}
    </div>
  );
}
