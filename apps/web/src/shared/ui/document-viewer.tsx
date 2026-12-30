import type { ReactNode } from "react";

import AppHeader from "@/shared/layout/app-header";

/** 읽기 전용 문서 화면. 본문은 호출자가 안전한 React 요소로 제공한다. */
export default function DocumentViewer({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="bg-surface-primary flex min-h-dvh flex-col">
      <AppHeader title={title} nested borderless />
      <article className="text-body-lg text-fg-neutral min-w-0 flex-1 px-4 pt-5 pb-[calc(var(--safe-area-bottom)+24px)] break-words">
        {children}
      </article>
    </main>
  );
}
