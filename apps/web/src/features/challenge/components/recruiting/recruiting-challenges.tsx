"use client";

import { ChevronDown, Search, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import LoginRequiredLink from "@/features/auth/components/login-required-link";
import { useMyInfo } from "@/features/auth/use-my-info";
import { ApiError } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import BottomSheet from "@/shared/ui/bottom-sheet";
import { Chip } from "@/shared/ui/chip";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { CloseIcon } from "@/shared/ui/icons";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";

import type { RecruitingFilter } from "../../recruiting-types";
import { useRecruitingChallenges } from "../../use-recruiting-challenges";
import { CATEGORY_META } from "../category-picker";
import RecruitingCard from "./recruiting-card";

const FILTER_CATEGORIES = ["STUDY", "EXERCISE", "CAREER", "LIFESTYLE", "READING"] as const;

/**
 * 모집중 탭(위키 5.2): 검색창 + 카테고리 칩 + 모집 중인 공개 챌린지 목록.
 * 검색은 서버 검색이라 입력할 때마다가 아니라 제출(엔터·검색 버튼)할 때 보낸다.
 * 목록 끝이 보이면 다음 페이지를 불러온다.
 */
export default function RecruitingChallenges() {
  const [filter, setFilter] = useState<RecruitingFilter>({});
  const [keywordInput, setKeywordInput] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [overlayTop, setOverlayTop] = useState(0);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [draftCategory, setDraftCategory] = useState<RecruitingFilter["category"]>();

  useEffect(() => {
    if (!searchFocused) return;
    const update = () => setOverlayTop(formRef.current?.getBoundingClientRect().bottom ?? 0);
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    window.visualViewport?.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      window.visualViewport?.removeEventListener("resize", update);
    };
  }, [searchFocused]);

  const submitKeyword = (event: FormEvent) => {
    event.preventDefault();
    const keyword = keywordInput.trim();
    searchRef.current?.blur();
    setFilter((prev) => ({ ...prev, keyword: keyword || undefined }));
  };

  return (
    <main className="flex flex-1 flex-col">
      <div className="bg-background-primary flex flex-col px-4">
        <form
          ref={formRef}
          role="search"
          onSubmit={submitKeyword}
          className="relative z-30 flex py-2"
        >
          <button
            type="submit"
            aria-label="검색"
            className="text-fg-tertiary absolute top-2 left-0 z-10 flex size-11 items-center justify-center"
          >
            <Search aria-hidden className="size-5" />
          </button>
          <input
            ref={searchRef}
            type="text"
            value={keywordInput}
            onFocus={() => {
              setOverlayTop(formRef.current?.getBoundingClientRect().bottom ?? 0);
              setSearchFocused(true);
            }}
            onBlur={() => setSearchFocused(false)}
            onKeyDown={(event) => {
              if (event.key === "Escape") event.currentTarget.blur();
              if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault();
            }}
            onChange={(event) => setKeywordInput(event.target.value)}
            placeholder="챌린지 검색 (예: 기상,토익)"
            aria-label="챌린지 검색"
            enterKeyHint="search"
            className="bg-surface-secondary rounded-12 text-body-md font-body-normal text-fg-primary placeholder:text-fg-disabled focus-visible:ring-line-focus h-11 w-full pr-11 pl-10 outline-none focus-visible:ring-2"
          />
          {keywordInput && (
            <button
              type="button"
              aria-label="검색어 지우기"
              onClick={() => setKeywordInput("")}
              className="text-fg-tertiary absolute top-2 right-0 flex size-11 items-center justify-center"
            >
              <XCircle aria-hidden className="size-5" />
            </button>
          )}
        </form>

        <div
          className="border-line-subtle flex gap-2 border-b pt-1 pb-2"
          aria-label="필터"
          inert={searchFocused}
        >
          <Chip
            selected={Boolean(filter.category)}
            variant="outlinedSolidBrand"
            className="font-title aria-pressed:font-title h-[34px] rounded-full"
            onClick={() => {
              setDraftCategory(filter.category);
              setCategoryOpen(true);
            }}
          >
            관심분야 <ChevronDown aria-hidden className="size-4" />
          </Chip>
        </div>
      </div>

      {searchFocused && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="검색 입력 닫기"
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => searchRef.current?.blur()}
          className="bg-surface-inverse/30 fixed inset-x-0 bottom-0 z-20"
          style={{ top: overlayTop }}
        />
      )}
      <div
        className="bg-background-secondary flex flex-1 flex-col gap-3 pt-3 pb-6"
        inert={searchFocused}
      >
        <RecruitingList
          filter={filter}
          onSearchAgain={() => {
            setKeywordInput("");
            setFilter((prev) => ({ ...prev, keyword: undefined }));
          }}
          onRestoreSearchFocus={() => searchRef.current?.focus()}
        />
      </div>
      <BottomSheet
        open={categoryOpen}
        onOpenChange={setCategoryOpen}
        title="관심분야"
        action={
          <button type="button" aria-label="닫기" onClick={() => setCategoryOpen(false)}>
            <CloseIcon aria-hidden className="size-6" />
          </button>
        }
      >
        <div role="group" aria-label="관심분야" className="flex flex-col">
          {FILTER_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={draftCategory === category}
              onClick={() =>
                setDraftCategory((previous) => (previous === category ? undefined : category))
              }
              className="text-body-lg text-fg-neutral aria-pressed:text-fg-brand aria-pressed:font-title focus-visible:ring-line-focus flex h-12 items-center px-4 text-left focus-visible:ring-2"
            >
              {CATEGORY_META[category].label}
            </button>
          ))}
        </div>
        <Button
          fullWidth
          disabled={draftCategory === filter.category}
          onClick={() => {
            setFilter((prev) => ({ ...prev, category: draftCategory }));
            setCategoryOpen(false);
          }}
        >
          선택완료
        </Button>
      </BottomSheet>
    </main>
  );
}

function RecruitingList({
  filter,
  onSearchAgain,
  onRestoreSearchFocus,
}: {
  filter: RecruitingFilter;
  onSearchAgain: () => void;
  onRestoreSearchFocus: () => void;
}) {
  const router = useRouter();
  const { error: myInfoError } = useMyInfo();
  const {
    data,
    error,
    isPending,
    refetch,
    isRefetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useRecruitingChallenges(filter);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // 목록 끝(sentinel)이 화면에 들어오면 다음 페이지를 부른다.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNextPage) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isFetchingNextPage) fetchNextPage();
      },
      { rootMargin: "200px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isPending) {
    return (
      <ul
        aria-busy="true"
        aria-label="챌린지 목록을 불러오는 중"
        className="flex flex-col gap-4 px-4"
      >
        {[0, 1, 2].map((key) => (
          <li key={key}>
            <Skeleton className="rounded-12 h-[104px]" />
          </li>
        ))}
      </ul>
    );
  }

  if (error) {
    // TODO: 비로그인 모집중 탭 범위(FE-O2)가 정해지면 401 화면을 맞춘다.
    if (error instanceof ApiError && error.status === 401) {
      return (
        <ListMessage message="로그인하고 함께할 챌린지를 찾아보세요.">
          <Button asChild variant="outline" size="md">
            <Link href="/login">로그인하기</Link>
          </Button>
        </ListMessage>
      );
    }
    return (
      <ListMessage message="정보를 불러오지 못했어요.">
        <Button variant="outline" size="md" onClick={() => refetch()} disabled={isRefetching}>
          다시 시도
        </Button>
      </ListMessage>
    );
  }

  const challenges = data.pages.flatMap((page) => page.items);
  if (challenges.length === 0) {
    const filtered = Boolean(filter.category || filter.keyword);
    return (
      <>
        <ListMessage
          message={filtered ? "조건에 맞는 챌린지가 없어요." : "지금 모집 중인 챌린지가 없어요."}
        >
          <Button asChild size="md">
            <LoginRequiredLink href="/challenges/new/daily">챌린지 만들기</LoginRequiredLink>
          </Button>
        </ListMessage>
        {filter.keyword && (
          <ConfirmDialog
            open
            onOpenChange={(open) => !open && onSearchAgain()}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              onRestoreSearchFocus();
            }}
            title={`‘${filter.keyword}’ 결과가 없어요`}
            description="다른 단어로 찾아보세요!"
            cancelLabel="다시 검색하기"
            confirmLabel="직접 만들기"
            onConfirm={() =>
              router.push(
                myInfoError instanceof ApiError && myInfoError.status === 401
                  ? "/login"
                  : "/challenges/new/daily",
              )
            }
          />
        )}
      </>
    );
  }

  return (
    <>
      <ul className="flex flex-col gap-4 px-4">
        {challenges.map((challenge) => (
          <li key={challenge.id}>
            <RecruitingCard challenge={challenge} />
          </li>
        ))}
      </ul>
      <div ref={sentinelRef} aria-hidden />
      {isFetchingNextPage && (
        <div className="flex justify-center">
          <Spinner size={32} />
        </div>
      )}
      {/* 다음 페이지 요청이 실패하면 자동으로 다시 부르지 않으므로 직접 다시 시도할 수 있게 한다. */}
      {hasNextPage && !isFetchingNextPage && (
        <div className="flex justify-center">
          <Button variant="outline" size="sm" onClick={() => fetchNextPage()}>
            더 보기
          </Button>
        </div>
      )}
    </>
  );
}

function ListMessage({ message, children }: { message: string; children?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16">
      <p className="text-body-md font-body-normal text-fg-tertiary">{message}</p>
      {children}
    </div>
  );
}
