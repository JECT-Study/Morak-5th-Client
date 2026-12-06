import { cn } from "@/shared/lib/utils";

type LogoProps = {
  className?: string;
};

/**
 * 모락 로고. 디자이너 로고가 나오기 전까지 시안(로그인 2838:17944)의 "Logo" 자리 표시 글자를 그대로 쓴다.
 * 로고가 나오면 이 컴포넌트 안만 SVG로 바꾼다.
 */
export function Logo({ className }: LogoProps) {
  return (
    <span
      role="img"
      aria-label="모락"
      className={cn("text-title-4 font-title text-fg-brand", className)}
    >
      Logo
    </span>
  );
}
