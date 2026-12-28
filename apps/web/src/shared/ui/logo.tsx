import Image from "next/image";

import { cn } from "@/shared/lib/utils";

type LogoProps = {
  className?: string;
};

/**
 * 모락 로고. 홈 헤더 시안(`4838:38100`)의 MORAK 워드마크(94×22)다.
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
