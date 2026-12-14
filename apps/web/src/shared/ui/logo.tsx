import Image from "next/image";

import { cn } from "@/shared/lib/utils";

type LogoProps = {
  className?: string;
};

/**
 * 모락 로고. Figma 최종 로고 섹션(`5451:27116`)이 비어 있어 홈 헤더 시안(`4838:38100`)의
 * MORAK 워드마크(94×22)를 임시로 쓴다. 최종 로고가 정해지면 `public/images/morak-wordmark.svg`만 바꾼다.
 */
export function Logo({ className }: LogoProps) {
  return (
    <Image
      src="/images/morak-wordmark.svg"
      alt="모락"
      width={94}
      height={22}
      priority
      className={cn("h-[22px] w-[94px]", className)}
    />
  );
}
