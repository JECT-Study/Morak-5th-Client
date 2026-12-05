import { CalendarDays, Coins, ImageIcon, Users } from "lucide-react";
import Image from "next/image";
import { Badge } from "@/shared/ui/badge";
import { formatPeriodWithDuration } from "../../utils";

type Props = {
  title: string;
  coverImageUrl?: string | null;
  isPrivate: boolean;
  startDate: string;
  endDate: string;
  memberCount: number;
  capacity: number;
  pointAmount: number;
};
export default function ChallengeInfo({
  title,
  coverImageUrl,
  isPrivate,
  startDate,
  endDate,
  memberCount,
  capacity,
  pointAmount,
}: Props) {
  return (
    <article className="bg-surface-primary flex items-center gap-4 px-4 py-4">
      <div className="min-w-0 flex-1 space-y-1">
        {isPrivate && (
          <Badge variant="neutral" size="sm">
            비공개
          </Badge>
        )}
        <h2 className="text-title-2-5 font-title text-fg-neutral break-words">{title}</h2>
        <div className="text-body-md text-fg-secondary flex items-center gap-1">
          <CalendarDays aria-hidden className="text-icon-sub size-4 shrink-0" />
          {formatPeriodWithDuration(startDate, endDate)}
        </div>
        <div className="text-body-md text-fg-secondary flex flex-wrap gap-3">
          <span className="flex items-center gap-1">
            <Users aria-hidden className="text-icon-sub size-4" />
            {memberCount}/{capacity}명
          </span>
          {pointAmount > 0 && (
            <span className="flex items-center gap-1">
              <Coins aria-hidden className="text-icon-sub size-4" />
              {pointAmount.toLocaleString("ko-KR")}P
            </span>
          )}
        </div>
      </div>
      <div className="bg-surface-secondary rounded-24 relative flex size-20 shrink-0 items-center justify-center overflow-hidden">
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
          <ImageIcon aria-hidden className="text-icon-disabled size-6" />
        )}
      </div>
    </article>
  );
}
