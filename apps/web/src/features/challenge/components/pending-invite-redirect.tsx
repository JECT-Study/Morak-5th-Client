"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { useMyInfo } from "@/features/auth/use-my-info";

import { takePendingInvite } from "../pending-invite";

/**
 * 초대 링크로 들어왔다가 로그인하러 간 사람을, 로그인·온보딩이 끝나면 그 초대 화면으로 돌려보낸다.
 * - 온보딩을 마친 로그인 상태(내 정보의 onboarded)가 되면 저장된 코드를 꺼내 /invite/{코드}로 이동한다.
 * - 초대 화면에 있는 동안은 꺼내지 않는다(그 화면이 방금 저장한 코드를 바로 지우면 안 된다).
 * 로그인하지 않았으면 아무것도 하지 않는다.
 */
export default function PendingInviteRedirect() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: me } = useMyInfo();
  const ready = !!me?.onboarded && !pathname.startsWith("/invite");

  useEffect(() => {
    if (!ready) return;
    const code = takePendingInvite();
    if (code) router.replace(`/invite/${encodeURIComponent(code)}`);
  }, [ready, router]);

  return null;
}
