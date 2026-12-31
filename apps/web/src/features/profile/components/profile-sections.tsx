"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Avatar } from "@/shared/ui/avatar";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  HeartIcon,
  LinkIcon,
  MedalStarIcon,
} from "@/shared/ui/icons";

import { INTERESTS } from "@/features/onboarding/profile";
import { MedalTile } from "@/features/records/components/medal-tile";

import { CountGuide, RateGuide, stageImage } from "./record-guides";

import type { UserProfile } from "../types";
import type { MedalItem, MyRecords } from "@/features/records/types";

/**
 * 프로필 화면 조각(위키 6.2·6.5·6.6). 마이페이지와 (나중에) 타인 프로필이 같이 쓴다.
 * 순서: 프로필 → 개인 기록(모락이·개인 인증률·누적 완주·중도 실패) → 메달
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
 * 사진·닉네임·한 줄 소개·링크·관심 분야(Figma `3982:21238`). 소개·링크는 입력한 경우에만 보인다.
 * action은 본인 화면의 "내 정보 수정"처럼 소개 아래에 붙일 버튼이다(타인 프로필은 없음).
 */
export function ProfileHeader({ profile, action }: { profile: UserProfile; action?: ReactNode }) {
  return (
    <section aria-label="프로필" className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-3">
        <ProfileAvatar imageUrl={profile.profileImageUrl} />
        <div className="flex w-full flex-col gap-1 text-center">
          <p className="text-title-2-5 font-title text-fg-neutral truncate">{profile.nickname}</p>
          {profile.bio && (
            <p className="text-body-sm font-body-normal text-fg-secondary wrap-anywhere break-keep">
              {profile.bio}
            </p>
          )}
        </div>
        {action}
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
    </section>
  );
}

/**
 * 모락이 + 개인 인증률·누적 완주·중도 실패(위키 6.5, Figma `3982:21583`). 값과 단계는 서버 값 그대로 쓴다.
 * 인증 기록이 없으면 빈 막대와 "-"를 보인다(Figma `4220:22588`).
 * 가운데 모락이는 안내 시트의 "내 모락이"와 같은 단계 그림이고, 기록이 없으면 기본 불꽃 모락이다(12/31 오너 결정).
 */
export function RecordSection({ profile }: { profile: MyRecords }) {
  const hasRecord = profile.hasCertificationRecord && profile.certificationRate !== null;
  const stage = hasRecord ? profile.morakiStage : null;

  return (
    <section aria-labelledby="record-title" className="flex flex-col gap-2">
      <h2 id="record-title" className="text-title-1 font-title text-fg-neutral">
        개인 기록
      </h2>
      <div className="flex flex-col items-center gap-5 py-6">
        <div className="relative h-[104px] w-[153px]">
          {stage ? (
            <Image src={stageImage(stage)} alt="" fill className="object-contain" />
          ) : (
            // 모락이(153×104)와 번짐이 한 그림(233×144)이라, 모락이 자리만 차지하고 번짐은 밖으로 흘린다.
            <Image
              src="/images/chat-profile-flame.svg"
              alt=""
              width={233}
              height={144}
              className="absolute top-0 left-[-40px] max-w-none"
            />
          )}
        </div>
        <div
          aria-hidden
          className="bg-surface-tertiary rounded-12 relative h-2 w-[205px] overflow-hidden"
        >
          {hasRecord && (
            <div
              className="from-surface-brand-subtle-pressed to-surface-brand rounded-12 h-full bg-gradient-to-r"
              style={{ width: `${profile.certificationRate}%` }}
            />
          )}
        </div>
        <ul className="flex justify-center gap-6 py-2 max-[350px]:gap-4">
          <RecordItem value={`${hasRecord ? profile.certificationRate : "-"}%`}>
            <RateGuide stage={stage} />
          </RecordItem>
          <RecordItem value={`${hasRecord ? profile.completedCount : "-"}회`}>
            <CountGuide label="누적 완주">
              퇴장 없이 예정된 종료일까지 참여한 챌린지 수예요.
            </CountGuide>
          </RecordItem>
          <RecordItem value={`${hasRecord ? profile.midwayFailCount : "-"}회`}>
            <CountGuide label="중도 실패" align="end">
              개인 실패가 누적되어 퇴장한 챌린지 수예요. 퇴장한 챌린지마다 1회로 집계돼요. 업무
              경고는 중도 실패 횟수에 포함되지 않아요.
            </CountGuide>
          </RecordItem>
        </ul>
      </div>
    </section>
  );
}

function RecordItem({ value, children }: { value: string; children: ReactNode }) {
  return (
    <li className="flex w-[85px] flex-col items-center gap-0.5">
      <span className="text-title-1 font-title text-fg-neutral">{value}</span>
      {children}
    </li>
  );
}

const MIN_MEDAL_SLOTS = 4;

/**
 * 획득한 메달을 옆으로 넘겨 본다(위키 6.6, Figma `3965:20568`·`4220:32081`). 네 자리가 안 되면 잠긴 메달로 채우고,
 * 하나도 없으면 안내를 보인다.
 */
export function MedalSection({ medals }: { medals: MedalItem[] }) {
  return (
    <section aria-labelledby="medal-title" className="flex flex-col gap-3">
      <div className="flex items-center justify-between py-2">
        <h2 id="medal-title" className="text-title-1 font-title text-fg-neutral">
          획득 메달
        </h2>
        <Link
          href="/my/medals"
          aria-label="획득 메달 더 보기"
          className="text-body-sm font-body-normal text-fg-secondary focus-visible:ring-line-focus flex items-center gap-2 py-1 focus-visible:ring-2 focus-visible:outline-none"
        >
          더 보기
          <ArrowRightIcon aria-hidden className="text-icon-sub size-4" />
        </Link>
      </div>
      {medals.length === 0 ? (
        <div className="text-fg-secondary flex flex-col items-center gap-2">
          <MedalStarIcon aria-hidden />
          <p className="text-body-sm font-body-strong text-center break-keep">
            아직 획득한 메달이 없어요.
          </p>
        </div>
      ) : (
        <ul className="relative -mx-4 flex [scrollbar-width:none] gap-4 overflow-x-auto px-4 [&::-webkit-scrollbar]:hidden [&>li]:w-24 [&>li]:shrink-0">
          {medals.map((medal) => (
            <MedalTile key={medal.code} medal={medal} />
          ))}
          {Array.from({ length: Math.max(0, MIN_MEDAL_SLOTS - medals.length) }, (_, index) => (
            <MedalTile key={index} medal={null} />
          ))}
        </ul>
      )}
    </section>
  );
}
