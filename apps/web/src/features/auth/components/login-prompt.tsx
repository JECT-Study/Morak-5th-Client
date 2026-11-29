import Link from "next/link";

import { Button } from "@/shared/ui/button";

/** 로그인해야 볼 수 있는 화면에서 로그인하지 않았을 때(401) 보이는 안내 + 로그인하기 */
export default function LoginPrompt({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-16 text-center">
      <p className="text-body-md font-body-normal text-fg-tertiary break-keep">{message}</p>
      <Button asChild variant="outline" size="md">
        <Link href="/login">로그인하기</Link>
      </Button>
    </div>
  );
}
