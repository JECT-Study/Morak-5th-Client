import Image from "next/image";

import { LockIcon } from "@/shared/ui/icons";

import type { TodayMember } from "../../today-members";

type TodayMembersProps = {
  members: TodayMember[];
  /** 오늘 승인된 인증 수 */
  certifiedCount: number;
  /** 오늘 인증 대상 팀원 수 */
  targetCount: number;
  onOpen: (userId: number, submittedAt: string, button: HTMLButtonElement) => void;
};

/** "오늘 인증한 팀원" 요약과 팀원 칸(Figma Today Done, 칸 60px, 많으면 가로 스크롤) */
export default function TodayMembers({
  members,
  certifiedCount,
  targetCount,
  onOpen,
}: TodayMembersProps) {
  return (
    <>
      <p className="flex items-center justify-between whitespace-nowrap">
        <span className="text-title-0 font-title text-fg-neutral">오늘 인증한 팀원</span>
        <span className="text-body-md">
          <span className="font-title text-fg-brand">{certifiedCount}명</span>{" "}
          <span className="font-body-normal text-fg-tertiary">/ {targetCount}명</span>
        </span>
      </p>
      <ul
        // 홈 캐러셀이 이 영역의 터치 스와이프를 가져가지 않게 표시한다.
        data-horizontal-scroll
        className="flex scrollbar-none gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden"
      >
        {members.map((member) => (
          <li
            key={member.key}
            className="flex w-15 shrink-0 flex-col items-center gap-1.5 pt-2 pb-2.5"
          >
            <span className="relative flex size-14 items-center justify-center">
              {member.imageUrl && member.userId !== undefined && member.submittedAt ? (
                // 5분짜리 서명 주소라 Next 이미지 최적화를 거치지 않는다(허용 도메인이 아니라 400이 난다).
                <button
                  type="button"
                  aria-label={`${member.name ?? "팀원"}의 인증 스토리 보기`}
                  onClick={(event) =>
                    onOpen(member.userId!, member.submittedAt!, event.currentTarget)
                  }
                  className="focus-visible:ring-line-focus rounded-full focus-visible:ring-2 focus-visible:outline-none"
                >
                  <Image
                    src={member.imageUrl}
                    alt=""
                    width={48}
                    height={48}
                    unoptimized
                    className="size-12 rounded-full object-cover"
                  />
                </button>
              ) : member.locked ? (
                <span className="bg-surface-secondary text-icon-disabled flex size-12 items-center justify-center rounded-full">
                  <LockIcon aria-hidden className="size-5" />
                </span>
              ) : (
                <Image src="/images/member-avatar-empty.svg" alt="" width={56} height={56} />
              )}
            </span>
            <span className="flex flex-col items-center whitespace-nowrap">
              <span className="text-body-md font-title text-fg-neutral min-h-5">{member.name}</span>
              <span className="text-caption font-body-normal text-fg-tertiary">{member.label}</span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
