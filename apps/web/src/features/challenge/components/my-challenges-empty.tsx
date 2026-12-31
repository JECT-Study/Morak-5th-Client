import Link from "next/link";

import LoginRequiredLink from "@/features/auth/components/login-required-link";
import { Button } from "@/shared/ui/button";
import { AddIcon, SearchIcon } from "@/shared/ui/icons";

/** 참여 중인 챌린지가 없을 때 홈에 보여주는 안내(Figma 빈 화면 `4625:31747`). 시안처럼 화면 전체의 가운데에 오게 위를 20 비운다. */
export default function MyChallengesEmpty() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center px-15 pt-5 text-center">
      <div className="flex w-full flex-col gap-4">
        <div className="flex flex-col gap-1.25">
          <h2 className="text-title-1 font-title text-fg-neutral">
            아직 참여중인 챌린지가 없어요!
          </h2>
          <p className="text-body-lg font-body-normal text-fg-secondary">
            관심 있는 챌린지를 찾아보거나
            <br />
            직접 만들어보세요
          </p>
        </div>
        <div className="flex w-full flex-col gap-2">
          <Button asChild fullWidth>
            <Link href="/challenges">
              <SearchIcon aria-hidden />
              챌린지 검색하기
            </Link>
          </Button>
          <Button asChild variant="outline" fullWidth>
            <LoginRequiredLink href="/challenges/new/daily">
              <AddIcon aria-hidden />
              직접 만들기
            </LoginRequiredLink>
          </Button>
        </div>
      </div>
    </section>
  );
}
