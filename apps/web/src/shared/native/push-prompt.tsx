"use client";

import { usePathname } from "next/navigation";

import { useMyInfo } from "@/features/auth/use-my-info";

import { PushPromptDialog } from "./push-dialogs";
import { useAppFeature } from "./use-app-feature";
import { usePushPrompt } from "./use-push-prompt";

/**
 * 앱에서 온보딩을 마친 계정이 로그인한 상태면 푸시 사전 안내를 이 기기에서 한 번 보여 준다.
 * 예전에 OS 권한 창을 바로 띄우던 시점 그대로이고, 창은 "알림받기"를 눌러야 뜬다.
 * 온보딩 중에는 마지막 "완료"에서 같은 안내를 띄우므로(OnboardingFlow) 여기서는 띄우지 않는다.
 * 브라우저에서는 내 정보도 부르지 않는다.
 */
export default function PushPrompt() {
  const pathname = usePathname();
  const supported = useAppFeature("pushPermission");
  return supported && !pathname.startsWith("/onboarding") ? <PromptWhenLoggedIn /> : null;
}

function PromptWhenLoggedIn() {
  const { data: me } = useMyInfo();
  const { needed, later, allow } = usePushPrompt();
  return <PushPromptDialog open={needed && !!me?.onboarded} onLater={later} onConfirm={allow} />;
}
