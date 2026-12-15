"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { useChatIdentity } from "@/features/chat/use-chat-list";
import { ApiError } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import { LoadingState } from "@/shared/ui/spinner";

export function AccountGate({ children }: { children: (userId: number) => ReactNode }) {
  const identity = useChatIdentity();
  if (identity.isError) {
    const loggedOut = identity.error instanceof ApiError && identity.error.status === 401;
    return (
      <main className="flex flex-1 flex-col items-center gap-4 p-8">
        <p>{loggedOut ? "로그인해 주세요." : "계정을 확인하지 못했어요."}</p>
        {loggedOut ? (
          <Button asChild variant="outline">
            <Link href="/login">로그인하기</Link>
          </Button>
        ) : (
          <Button variant="outline" onClick={() => void identity.refetch()}>
            다시 시도
          </Button>
        )}
      </main>
    );
  }
  if (!identity.isFetchedAfterMount || !identity.data) return <LoadingState label="계정 확인 중" />;
  return <>{children(identity.data.userId)}</>;
}
