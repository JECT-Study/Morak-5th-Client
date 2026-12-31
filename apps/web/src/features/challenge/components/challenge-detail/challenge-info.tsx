import Image from "next/image";
import { Badge } from "@/shared/ui/badge";
import { CalendarIcon, ImageFillIcon, PointIcon, UsersIcon } from "@/shared/ui/icons";
import { formatPeriodWithDuration } from "../../utils";

type ChallengeInfoProps = {
  title: string;
  /** 표지 사진. 없으면 기본 이미지 표시를 보여준다. */
  coverImageUrl?: string | null;
  isPrivate: boolean;
  /** 챌린지 기간("YYYY-MM-DD"). */
  startDate: string;
  endDate: string;
  memberCount: number;
  capacity: number;
  /** 1인당 참여 포인트. 0이면 표시하지 않는다. */
  pointAmount: number;
};
/** 챌린지 상세 상단의 제목, 기간, 인원, 포인트와 썸네일. */
export default function ChallengeInfo({
  title,
  coverImageUrl,
  isPrivate,
  startDate,
  endDate,
  memberCount,
  capacity,
  pointAmount,
}: ChallengeInfoProps) {
  return (
    <article className="bg-surface-primary flex items-center gap-4 px-4 py-2">
      <div className="flex min-w-0 flex-1 flex-col items-start">
        {isPrivate && (
          <Badge
            variant="neutral"
            size="sm"
            className="bg-surface-secondary text-fg-neutral font-title mb-2"
          >
            비공개
          </Badge>
        )}
        <h2 className="text-title-2-5 font-title text-fg-neutral break-words">{title}</h2>
        <div className="text-body-md text-fg-secondary mt-3 flex items-center gap-1 leading-5">
          <CalendarIcon aria-hidden className="text-icon-sub size-4 shrink-0" />
          {formatPeriodWithDuration(startDate, endDate)}
        </div>
        <div className="text-body-md text-fg-secondary mt-1 flex flex-wrap gap-2 leading-5">
          <span className="flex items-center gap-1">
            <UsersIcon aria-hidden className="text-icon-sub size-4" />
            {memberCount}/{capacity}명
          </span>
          {pointAmount > 0 && (
            <span className="flex items-center gap-1">
              <PointIcon aria-hidden className="text-icon-sub size-4" />
              {pointAmount.toLocaleString("ko-KR")}P
            </span>
          )}
        </div>
      </div>
      <div className="bg-surface-tertiary rounded-24 relative flex size-20 shrink-0 items-center justify-center overflow-hidden">
        {coverImageUrl ? (
          <Image
            src={coverImageUrl}
            alt=""
            fill
            sizes="80px"
            unoptimized
            className="object-cover"
          />
        ) : (
          <ImageFillIcon aria-hidden className="text-icon-disabled size-6" />
        )}
      </div>
    </article>
  );
}
