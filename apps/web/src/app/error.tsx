"use client";

import Image from "next/image";
import { useEffect } from "react";

import { Button } from "@/shared/ui/button";

type ErrorProps = {
  error: unknown;
  /** 화면을 다시 불러온다. "다시 시도하기" 버튼이 부른다. */
  retry: () => void;
  /** 다시 불러오지 않고 오류 상태만 지운다. */
  reset: () => void;
};

/** 화면을 그리다 오류가 나면 보이는 화면(Figma Error_home 4994:36390). */
export default function ErrorPage({ error, retry }: ErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 text-center">
      <Image src="/images/grapic-caution.svg" alt="" width={80} height={80} />
      <div className="flex flex-col items-center gap-4">
        <div className="flex flex-col items-center gap-[5px]">
          <h1 className="text-title-1 font-title text-fg-neutral">앗, 잠시 문제가 생겼어요!</h1>
          <p className="text-body-lg font-body-normal text-fg-secondary whitespace-pre-line">
            {"페이지를 불러오는 중 문제가 발생했어요.\n잠시 후 다시 시도해주세요"}
          </p>
        </div>
        <Button size="md" onClick={retry}>
          다시 시도하기
        </Button>
      </div>
    </main>
  );
}
