"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertDialog, DropdownMenu } from "radix-ui";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import LoginRequiredLink from "@/features/auth/components/login-required-link";
import { useMyInfo } from "@/features/auth/use-my-info";
import { ApiError } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import BottomSheet from "@/shared/ui/bottom-sheet";
import { Chip } from "@/shared/ui/chip";
import {
  ArrowDownIcon,
  CloseFillIcon,
  CloseIcon,
  FilterIcon,
  RotateIcon,
  SearchIcon,
} from "@/shared/ui/icons";
import { Modal, ModalBody, ModalDescription, ModalFooter, ModalTitle } from "@/shared/ui/modal";
import { SheetOptionList } from "@/shared/ui/sheet-option-list";
import { Skeleton } from "@/shared/ui/skeleton";
import { Slider } from "@/shared/ui/slider";

import { filterAndSortChallenges, type RecruitingSort } from "../../recruiting-filter";
import { parseRecruitingQuery, toRecruitingQuery } from "../../recruiting-query";
import type { RecruitingFilter } from "../../recruiting-types";
import { useRecruitingChallenges } from "../../use-recruiting-challenges";
import { CATEGORY_META } from "../category-picker";
import RecruitingCard from "./recruiting-card";

const FILTER_CATEGORIES = ["STUDY", "EXERCISE", "CAREER", "LIFESTYLE", "READING"] as const;

/** 칩 화살표. 고른 칩(주황)에서는 흰색이다. */
const CHIP_ARROW = "text-icon-disabled in-aria-pressed:text-icon-inverse";

/**
 * 모집중 탭(위키 5.2): 검색창 + 카테고리 칩 + 모집 중인 공개 챌린지 목록.
 * 검색은 서버 검색이라 입력할 때마다가 아니라 제출(엔터·검색 버튼)할 때 보낸다.
 * 서버 검색 결과를 수집한 뒤 기간과 포인트를 적용한다.
 */
export default function RecruitingChallenges() {
  // 검색 조건은 URL 쿼리에 둔다. 상세에 다녀와도(뒤로가기) 그대로 남는다.
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { filter, sort } = parseRecruitingQuery(searchParams);
  const replaceQuery = (nextFilter: RecruitingFilter, nextSort: RecruitingSort) => {
    const query = toRecruitingQuery(nextFilter, nextSort);
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };
  const setFilter = (next: RecruitingFilter | ((prev: RecruitingFilter) => RecruitingFilter)) =>
    replaceQuery(typeof next === "function" ? next(filter) : next, sort);
  const setSort = (next: RecruitingSort) => replaceQuery(filter, next);
  const [keywordInput, setKeywordInput] = useState(filter.keyword ?? "");
  const searchRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const categoryButtonRef = useRef<HTMLButtonElement>(null);
  const sheetButtonRef = useRef<HTMLButtonElement | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [overlayTop, setOverlayTop] = useState(0);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [sheet, setSheet] = useState<"all" | "duration" | "point" | null>(null);
  const [draft, setDraft] = useState<RecruitingFilter>({});
  const activeCount =
    Number(filter.category !== undefined) +
    Number(filter.duration !== undefined) +
    Number(filter.maxPoint !== undefined);
  // 하나만 고르면 그 칩만 주황으로, 둘 이상이면 칩은 그대로 두고 필터 버튼의 개수로 알린다(Figma 3181:13763 · 3178:11653).
  const single = activeCount === 1;
  const combined = activeCount > 1;
  // 초기화 버튼이 추가되는 좁은 화면에서도 마지막 칩의 화살표까지 보인다.
  const chipClass = combined ? "px-[11px] max-[360px]:gap-0.5 max-[360px]:px-1.5" : "px-[11px]";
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

  // 0P를 명시적으로 고른 것과 포인트 조건이 없는 것은 다르다.
  const selectInitialPoint = () => {
    setDraft((prev) => (prev.maxPoint === undefined ? { ...prev, maxPoint: 0 } : prev));
  };
  const pointSlider = (
    <div
      className={
        draft.maxPoint === undefined
          ? "[&_[aria-hidden]>span]:text-fg-tertiary [&_[aria-hidden]>span]:font-label-normal"
          : undefined
      }
      onPointerDown={selectInitialPoint}
      onKeyDown={(event) => {
        if (
          [
            "ArrowLeft",
            "ArrowRight",
            "ArrowUp",
            "ArrowDown",
            "Home",
            "End",
            "PageUp",
            "PageDown",
          ].includes(event.key)
        ) {
          selectInitialPoint();
        }
      }}
    >
      <Slider
        label="최대 포인트"
        value={draft.maxPoint ?? 0}
        onValueChange={(maxPoint) => setDraft((prev) => ({ ...prev, maxPoint }))}
      />
    </div>
  );

  return (
    <main className="flex flex-1 flex-col">
      <div className="bg-background-primary flex flex-col">
        <form
          ref={formRef}
          role="search"
          onSubmit={submitKeyword}
          className="relative z-30 mx-4 flex py-2"
        >
          <button
            type="submit"
            aria-label="검색"
            className={`${keywordInput ? "text-icon-sub" : "text-icon-disabled"} absolute top-2 left-0 z-10 flex size-11 items-center justify-center`}
          >
            <SearchIcon aria-hidden className="size-5" />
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
            className="bg-surface-secondary rounded-12 text-body-lg font-body-normal text-fg-primary placeholder:text-fg-disabled caret-fg-brand h-11 w-full pr-11 pl-10 outline-none"
          />
          {keywordInput && (
            <button
              type="button"
              aria-label="검색어 지우기"
              onClick={() => setKeywordInput("")}
              className="text-icon-sub absolute top-2 right-0 flex size-11 items-center justify-center"
            >
              <CloseFillIcon aria-hidden />
            </button>
          )}
        </form>

        <div
          className="border-line-subtle flex items-center gap-2 border-b px-4 pt-1 pb-2 max-[375px]:gap-1"
          aria-label="필터"
          inert={searchFocused}
        >
          {combined && (
            <button
              type="button"
              aria-label="필터 초기화"
              onClick={() => setFilter({ keyword: filter.keyword })}
              className="border-line-subtle rounded-16 mr-1 flex h-8 w-[38px] shrink-0 items-center justify-center border max-[375px]:mr-0"
            >
              <RotateIcon aria-hidden className="text-icon-sub size-4" />
            </button>
          )}
          <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto max-[375px]:gap-1">
            <Chip
              ref={categoryButtonRef}
              selected={single && filter.category !== undefined}
              variant="outlinedSolidBrand"
              size="lg"
              className={chipClass}
              onClick={() => {
                setDraftCategory(filter.category);
                setCategoryOpen(true);
              }}
            >
              관심분야 <ArrowDownIcon aria-hidden className={CHIP_ARROW} />
            </Chip>
            {(
              [
                ["duration", "기간"],
                ["point", "포인트"],
              ] as const
            ).map(([key, label]) => (
              <Chip
                key={key}
                selected={
                  single &&
                  (key === "duration"
                    ? filter.duration !== undefined
                    : filter.maxPoint !== undefined)
                }
                variant="outlinedSolidBrand"
                size="lg"
                className={chipClass}
                onClick={(event) => {
                  sheetButtonRef.current = event.currentTarget;
                  setDraft(filter);
                  setSheet(key);
                }}
              >
                {label} <ArrowDownIcon aria-hidden className={CHIP_ARROW} />
              </Chip>
            ))}
          </div>
          <button
            type="button"
            aria-label={`통합 필터${activeCount ? ` ${activeCount}개 적용됨` : ""}`}
            onClick={(event) => {
              sheetButtonRef.current = event.currentTarget;
              setDraft(filter);
              setSheet("all");
            }}
            className={`relative flex size-8 shrink-0 items-center justify-center rounded-full border ${combined ? "border-line-brand bg-surface-brand-subtle text-fg-brand max-[378px]:-mr-[3px]" : "bg-icon-sub text-icon-inverse border-transparent"}`}
          >
            <FilterIcon aria-hidden className="size-4" />
            {combined && (
              <span
                aria-hidden
                className="bg-surface-brand text-fg-inverse text-label-sm font-title absolute -top-[5px] -right-[4px] flex size-[18px] items-center justify-center rounded-full"
              >
                {activeCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {searchFocused && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="검색 입력 닫기"
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => searchRef.current?.blur()}
          className="bg-static-black/50 fixed inset-x-0 bottom-0 z-20"
          style={{ top: overlayTop }}
        />
      )}
      <div
        className="bg-background-secondary flex flex-1 flex-col gap-[9px] pt-[15px] pb-6"
        inert={searchFocused}
      >
        <RecruitingList
          filter={filter}
          sort={sort}
          onSortChange={setSort}
          onSearchAgain={() => {
            setKeywordInput("");
            setFilter((prev) => ({ ...prev, keyword: undefined }));
          }}
          onRestoreSearchFocus={() => searchRef.current?.focus()}
        />
      </div>
      <BottomSheet
        open={sheet !== null}
        onOpenChange={(open) => {
          if (!open) setSheet(null);
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          sheetButtonRef.current?.focus();
        }}
        title={sheet === "all" ? "필터" : sheet === "duration" ? "기간" : "포인트"}
        footer={
          <Button
            fullWidth
            disabled={
              draft.category === filter.category &&
              draft.duration === filter.duration &&
              draft.maxPoint === filter.maxPoint
            }
            onClick={() => {
              setFilter(draft);
              setSheet(null);
            }}
          >
            선택완료
          </Button>
        }
        action={
          <button type="button" aria-label="닫기" onClick={() => setSheet(null)}>
            <CloseIcon aria-hidden className="size-7" />
          </button>
        }
      >
        {sheet === "all" && (
          <div className="flex flex-col gap-6 pt-6 pb-[38px] [&_h3]:leading-5">
            <section>
              <h3 className="text-label-md font-title text-fg-neutral mb-2">관심 분야</h3>
              <div className="flex flex-wrap gap-2">
                {FILTER_CATEGORIES.map((category) => (
                  <Chip
                    key={category}
                    size="lg"
                    selected={draft.category === category}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        category: prev.category === category ? undefined : category,
                      }))
                    }
                  >
                    {CATEGORY_META[category].label}
                  </Chip>
                ))}
              </div>
            </section>
            <section>
              <h3 className="text-label-md font-title text-fg-neutral mb-2">기간</h3>
              <div className="flex flex-wrap gap-2">
                {([7, 14, 30] as const).map((duration) => (
                  <Chip
                    key={duration}
                    size="lg"
                    selected={draft.duration === duration}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        duration: prev.duration === duration ? undefined : duration,
                      }))
                    }
                  >
                    {duration === 30 ? "30일 이상" : `${duration}일`}
                  </Chip>
                ))}
              </div>
            </section>
            <section>
              <h3 className="text-label-md font-title text-fg-neutral mb-5">포인트</h3>
              {pointSlider}
            </section>
          </div>
        )}
        {sheet === "duration" && (
          <SheetOptionList
            label="기간"
            options={([7, 14, 30] as const).map((duration) => ({
              value: duration,
              label: duration === 30 ? "30일 이상" : `${duration}일`,
            }))}
            selected={draft.duration}
            onSelect={(duration) =>
              setDraft((prev) => ({
                ...prev,
                duration: prev.duration === duration ? undefined : duration,
              }))
            }
          />
        )}
        {sheet === "point" && <div className="py-6">{pointSlider}</div>}
      </BottomSheet>
      <BottomSheet
        open={categoryOpen}
        onOpenChange={setCategoryOpen}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          categoryButtonRef.current?.focus();
        }}
        title="관심분야"
        footer={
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
        }
        action={
          <button type="button" aria-label="닫기" onClick={() => setCategoryOpen(false)}>
            <CloseIcon aria-hidden className="size-7" />
          </button>
        }
      >
        <SheetOptionList
          label="관심분야"
          options={FILTER_CATEGORIES.map((category) => ({
            value: category,
            label: CATEGORY_META[category].label,
          }))}
          selected={draftCategory}
          onSelect={(category) =>
            setDraftCategory((previous) => (previous === category ? undefined : category))
          }
        />
      </BottomSheet>
    </main>
  );
}

function RecruitingList({
  filter,
  onSearchAgain,
  onRestoreSearchFocus,
  sort,
  onSortChange,
}: {
  filter: RecruitingFilter;
  sort: RecruitingSort;
  onSortChange: (sort: RecruitingSort) => void;
  onSearchAgain: () => void;
  onRestoreSearchFocus: () => void;
}) {
  const router = useRouter();
  const { error: myInfoError } = useMyInfo();
  const { data, error, isPending, refetch, isRefetching } = useRecruitingChallenges(filter);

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

  if (!data) return null;
  const challenges = filterAndSortChallenges(data.items, filter, sort);
  if (challenges.length === 0) {
    const filtered = Boolean(
      filter.category || filter.keyword || filter.duration || filter.maxPoint !== undefined,
    );
    return (
      <>
        <ListMessage
          message={
            data.partial
              ? "최대 20페이지에서 조건에 맞는 챌린지가 없어요. 더 많은 결과가 있을 수 있어요."
              : filtered
                ? "조건에 맞는 챌린지가 없어요."
                : "지금 모집 중인 챌린지가 없어요."
          }
        >
          <Button asChild size="md">
            <LoginRequiredLink href="/challenges/new/daily">챌린지 만들기</LoginRequiredLink>
          </Button>
        </ListMessage>
        {filter.keyword && !data.partial && (
          <Modal
            open
            className="max-w-[317px]"
            onOpenChange={(open) => !open && onSearchAgain()}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              onRestoreSearchFocus();
            }}
          >
            <ModalBody className="text-center">
              <ModalTitle>‘{filter.keyword}’ 결과가 없어요</ModalTitle>
              <ModalDescription>다른 단어로 찾아보세요!</ModalDescription>
            </ModalBody>
            <ModalFooter>
              <AlertDialog.Cancel asChild>
                <Button variant="neutral">다시 검색하기</Button>
              </AlertDialog.Cancel>
              <Button
                onClick={() =>
                  router.push(
                    myInfoError instanceof ApiError && myInfoError.status === 401
                      ? "/login"
                      : "/challenges/new/daily",
                  )
                }
              >
                직접 만들기
              </Button>
            </ModalFooter>
          </Modal>
        )}
      </>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between px-4">
        <span className="text-body-lg font-body-strong text-fg-neutral">
          {data.partial
            ? `일부 결과 ${challenges.length}개 (최대 20페이지 수집)`
            : `총 ${challenges.length}개`}
        </span>
        <SortDropdown sort={sort} onSortChange={onSortChange} />
      </div>
      <ul className="flex flex-col gap-4 px-4">
        {challenges.map((challenge) => (
          <li key={challenge.id}>
            <RecruitingCard challenge={challenge} />
          </li>
        ))}
      </ul>
    </>
  );
}

const SORT_OPTIONS: { value: RecruitingSort; label: string }[] = [
  { value: "deadline", label: "마감 임박순" },
  { value: "latest", label: "최신순" },
  { value: "remaining", label: "남은 자리순" },
];

/**
 * 정렬 드롭다운(Figma Sort Dropdown 3178:11662).
 * 버튼: 14 Regular fg-secondary + 16px 화살표. 목록: 폭 129, 흰 카드 radius 12, shadow-raised,
 * 위아래 12·항목 간격 8, 항목 px16 py8 14 Medium.
 */
function SortDropdown({
  sort,
  onSortChange,
}: {
  sort: RecruitingSort;
  onSortChange: (sort: RecruitingSort) => void;
}) {
  const label = SORT_OPTIONS.find((option) => option.value === sort)?.label;
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`정렬: ${label}`}
          className="group text-body-sm font-body-normal text-fg-secondary rounded-8 focus-visible:ring-line-focus flex h-7 items-center gap-2 py-1 focus-visible:ring-2 focus-visible:outline-none"
        >
          {label}
          <ArrowDownIcon
            aria-hidden
            className="text-icon-sub shrink-0 transition-transform group-data-[state=open]:rotate-180"
          />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="bg-surface-primary rounded-12 shadow-raised motion-safe:data-[state=open]:animate-dropdown-in motion-safe:data-[state=closed]:animate-dropdown-out z-20 w-[129px] origin-(--radix-dropdown-menu-content-transform-origin) py-3"
        >
          <DropdownMenu.RadioGroup
            value={sort}
            onValueChange={(value) => onSortChange(value as RecruitingSort)}
            className="flex flex-col gap-2"
          >
            {SORT_OPTIONS.map((option) => (
              <DropdownMenu.RadioItem
                key={option.value}
                value={option.value}
                className="text-body-sm font-body-strong text-fg-secondary data-[highlighted]:bg-surface-secondary data-[state=checked]:text-fg-neutral cursor-pointer px-4 py-2 outline-none"
              >
                {option.label}
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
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
