import Image from "next/image";
import Link from "next/link";

import { Button } from "@/shared/ui/button";

/** 없는 주소로 들어오면 보이는 화면(Figma 404 page_home 4994:36471). */
export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 text-center">
      <Image src="/images/morak-dizzy.svg" alt="" width={100} height={104} />
      <div className="flex flex-col items-center gap-4">
        <div className="flex flex-col items-center gap-[5px]">
          <h1 className="text-title-1 font-title text-fg-neutral">페이지를 찾을 수 없어요</h1>
          <p className="text-body-lg font-body-normal text-fg-secondary whitespace-pre-line">
            {"주소가 잘못 되었거나 더 이상\n존재하지 않은 페이지에요"}
          </p>
        </div>
        <Button asChild variant="neutral" size="md">
          <Link href="/">홈으로 돌아가기</Link>
        </Button>
      </div>
    </main>
  );
}
