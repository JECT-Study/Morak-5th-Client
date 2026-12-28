import { Suspense } from "react";

import LoginRequiredLink from "@/features/auth/components/login-required-link";
import RecruitingChallenges from "@/features/challenge/components/recruiting/recruiting-challenges";
import AppHeader from "@/shared/layout/app-header";
import { IconButton } from "@/shared/ui/icon-button";
import { CreateIcon } from "@/shared/ui/icons";

export default function RecruitingChallengesPage() {
  return (
    <>
      <AppHeader
        title="모집 중"
        suffixAction={
          <IconButton asChild aria-label="챌린지 만들기">
            <LoginRequiredLink href="/challenges/new/daily">
              <CreateIcon aria-hidden />
            </LoginRequiredLink>
          </IconButton>
        }
      />
      {/* 검색 조건을 URL 쿼리에서 읽으므로 Suspense로 감싼다. */}
      <Suspense>
        <RecruitingChallenges />
      </Suspense>
    </>
  );
}
