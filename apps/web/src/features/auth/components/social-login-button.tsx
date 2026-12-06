"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type SVGProps,
} from "react";
import Image from "next/image";

import { Spinner } from "@/shared/ui/spinner";
import { isApp } from "@/shared/native/bridge";

import { GoogleLogo, KakaoLogo } from "./social-logos";

type SocialLoginButtonProps = {
  provider: "kakao" | "google";
  /** 백엔드가 아직 지원하지 않는 제공자는 비활성으로 보여준다. */
  disabled?: boolean;
};

const PROVIDER_STYLES: Record<
  SocialLoginButtonProps["provider"],
  { label: string; Logo: ComponentType<SVGProps<SVGSVGElement>>; className: string }
> = {
  kakao: {
    label: "카카오 로그인",
    Logo: KakaoLogo,
    className: "bg-surface-kakao text-fg-kakao",
  },
  google: {
    label: "구글로 시작하기",
    Logo: GoogleLogo,
    className: "bg-surface-google text-fg-google border border-line-google",
  },
};

/**
 * 소셜 로그인 버튼.
 * BFF 로그인 시작 라우트(/api/auth/[provider])로 페이지를 이동시켜야 해서 next/link가 아닌 <a>를 쓴다.
 * (Link는 미리 불러오기로 라우트를 호출해 state 쿠키를 덮어쓸 수 있다.)
 *
 * 누르면 로그인이 끝날 때까지 버튼을 비활성으로 두고 아래에 "로그인하는 중이에요"를 보인다.
 * 카카오에 이미 로그인돼 있으면 카카오 화면 없이 바로 돌아와 서버 로그인을 기다리는데, 그동안 이 화면이 그대로 남아 있어서다.
 * 카카오 가이드상 심볼·레이블은 바꿀 수 없어서 로딩 표시는 버튼 밖에 둔다.
 */
export default function SocialLoginButton({ provider, disabled = false }: SocialLoginButtonProps) {
  const { label, Logo, className: providerClassName } = PROVIDER_STYLES[provider];
  const [pending, setPending] = useState(false);
  // 서버·hydration 전에는 앱인지 알 수 없어서 null. 구글 버튼은 이때 자리만 잡아 두어 hydration 뒤 카카오 버튼이 밀리지 않게 한다.
  const browserAvailable = useSyncExternalStore<boolean | null>(
    subscribe,
    () => !isApp(),
    () => null,
  );

  // 뒤로가기로 이 화면이 캐시에서 다시 보이면(bfcache) 로딩 상태를 푼다.
  useEffect(() => {
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(false);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const className = `${providerClassName} text-title-0 font-title rounded-8 relative flex h-[50px] w-full items-center justify-center gap-2 overflow-hidden px-5 after:pointer-events-none after:absolute after:inset-0 after:bg-static-black after:opacity-0 after:transition-opacity after:duration-150 transition-[scale,opacity] duration-150 motion-safe:active:scale-98 hover:after:opacity-8 active:after:opacity-12 disabled:cursor-not-allowed disabled:opacity-40 disabled:after:hidden aria-disabled:pointer-events-none aria-disabled:opacity-60`;
  const content = (
    <>
      {provider === "google" ? (
        <Image src="/images/google-g.png" alt="" width={20} height={20} />
      ) : (
        <Logo className="size-5" />
      )}
      {label}
    </>
  );

  if (provider === "google" && browserAvailable === false) return null;
  if (provider === "google" && browserAvailable === null) {
    return (
      <div aria-hidden className={`${className} invisible`}>
        {content}
      </div>
    );
  }
  if (disabled) {
    return (
      <button type="button" disabled className={className}>
        {content}
      </button>
    );
  }
  return (
    <>
      <a
        href={`/api/auth/${provider}`}
        // 로그인 중에는 비활성으로 보이고 다시 눌러 요청이 겹치지 않게 막는다.
        aria-disabled={pending}
        onClick={(event) => {
          if (pending) event.preventDefault();
          else setPending(true);
        }}
        className={className}
      >
        {content}
      </a>
      {pending && (
        <p
          role="status"
          className="text-label-md font-label-normal text-fg-secondary flex items-center justify-center gap-2"
        >
          <Spinner size={20} label="로그인하는 중" />
          로그인하는 중이에요
        </p>
      )}
    </>
  );
}

function subscribe() {
  return () => {};
}
