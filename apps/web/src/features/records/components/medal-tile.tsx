import Image from "next/image";

import { SkeletonImage } from "@/shared/ui/skeleton-image";

/** 메달 한 칸(Figma "Locked Item"): 96px 상자(좁은 화면에서는 칸 너비)와 이름. medal이 null이면 잠긴 메달이다. */
export function MedalTile({ medal }: { medal: { name: string; iconUrl: string | null } | null }) {
  return (
    <li className="flex flex-col items-center gap-2">
      <div className="bg-surface-tertiary rounded-32 flex aspect-square w-full max-w-24 items-center justify-center">
        {medal ? (
          <SkeletonImage
            src={medal.iconUrl}
            className="rounded-24 size-5/6"
            imgClassName="object-contain"
          />
        ) : (
          <Image src="/images/chat-profile-lock.svg" alt="" width={34} height={34} />
        )}
      </div>
      {medal ? (
        <span className="text-body-lg font-body-normal text-fg-secondary text-center break-keep">
          {medal.name}
        </span>
      ) : (
        <>
          <span aria-hidden className="text-body-lg font-body-normal text-fg-disabled">
            ???
          </span>
          <span className="sr-only">잠긴 메달</span>
        </>
      )}
    </li>
  );
}
