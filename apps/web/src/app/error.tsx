"use client";

import { useEffect } from "react";

type ErrorProps = {
  error: unknown;
  /** 화면을 다시 불러온다. 시안(4994:36390)에 버튼이 없어 지금은 쓰지 않는다. */
  retry: () => void;
  /** 다시 불러오지 않고 오류 상태만 지운다. */
  reset: () => void;
};

/** 화면을 그리다 오류가 나면 보이는 화면(Figma Error_home 4994:36390). */
export default function ErrorPage({ error }: ErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-[5px] px-4 text-center">
      <h1 className="text-title-1 font-title text-fg-neutral">앗, 잠시 문제가 생겼어요!</h1>
      <p className="text-body-lg font-body-normal text-fg-secondary whitespace-pre-line">
        {"페이지를 불러오는 중 문제가 발생했어요.\n잠시 후 다시 시도해주세요"}
      </p>
    </main>
  );
}
