import Image from "next/image";
import Link from "next/link";

import DevLogin from "@/features/auth/components/dev-login";
import SocialLoginButton from "@/features/auth/components/social-login-button";
import { Suspense } from "react";
import LoginError from "@/features/auth/components/login-error";
import TermsStep from "@/features/auth/components/terms-step";

/** 로그인(Figma "Login" 2838:17944). 헤더 없이 상태바 아래 154px부터 시작하고, 버튼 묶음은 아래쪽에 붙인다. */
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 flex-col items-center gap-6 px-4 pt-[calc(var(--safe-area-top)+154px)] pb-[calc(var(--safe-area-bottom)+90px)] text-center">
      <Image src="/images/morak-wordmark-login.svg" alt="모락" width={126} height={32} priority />
      <div className="flex flex-col gap-2">
        <h1 className="text-title-4 font-title text-fg-neutral">함께하니까, 포기하지 않게</h1>
        <p className="text-body-lg font-body-normal text-fg-secondary break-keep">
          목표를 함께하고, 보증금으로 실천 의지를
          <br />
          더해 끝까지 완주해보세요!
        </p>
      </div>

      <div className="flex-1" />

      <div className="flex w-full flex-col gap-3">
        <Suspense>
          <LoginError searchParams={searchParams} />
        </Suspense>
        <SocialLoginButton provider="kakao" />
        {process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_REDIRECT_URI && (
          <SocialLoginButton provider="google" />
        )}
        {/* 터치 영역 py-3은 음수 마진으로 상쇄해 글자 위 16px(시안), 글자 아래부터 하단 여백 90px을 맞춘다. */}
        <Link
          href="/"
          className="text-label-md font-label-normal text-fg-secondary -mt-2 -mb-3 py-3"
        >
          로그인 없이 둘러보기
        </Link>
        <DevLogin />
      </div>

      {/* 가입 후 약관 동의 전이면 온보딩이 /login?step=terms로 보낸다. */}
      <Suspense>
        <TermsStep />
      </Suspense>
    </main>
  );
}
