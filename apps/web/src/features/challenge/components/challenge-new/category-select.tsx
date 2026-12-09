"use client";

import { useId, useRef, useState, type Ref } from "react";

import { CHALLENGE_CATEGORIES } from "@/features/challenge/create-schema";
import { cn } from "@/shared/lib/utils";
import BottomSheet from "@/shared/ui/bottom-sheet";
import { Button } from "@/shared/ui/button";
import { ArrowDownIcon, CloseIcon } from "@/shared/ui/icons";
import { SheetOptionList } from "@/shared/ui/sheet-option-list";

import { CATEGORY_META } from "../category-picker";

type ChallengeCategory = (typeof CHALLENGE_CATEGORIES)[number];

/** 시트 목록 순서(Figma "Interests list") */
const SHEET_ORDER: ChallengeCategory[] = ["STUDY", "EXERCISE", "CAREER", "LIFESTYLE", "READING"];

type CategorySelectProps = {
  value: ChallengeCategory | undefined;
  onChange: (value: ChallengeCategory) => void;
  error?: string;
  /** RHF Controller의 field.ref. 검증 실패 시 이 칸으로 포커스가 간다. */
  ref?: Ref<HTMLButtonElement>;
};

/**
 * 카테고리 선택 칸(Figma "Select field")과 바텀시트(Figma "Bottom sheet/List").
 * 칸을 누르면 시트가 열리고, 목록에서 고른 뒤 "선택완료"를 눌러야 반영된다.
 */
export default function CategorySelect({ value, onChange, error, ref }: CategorySelectProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ChallengeCategory | undefined>(value);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const openSheet = () => {
    setDraft(value);
    setOpen(true);
  };

  return (
    <div className="flex flex-col gap-2">
      <span
        id={`${id}-label`}
        className="text-label-lg font-title text-fg-neutral flex gap-0.5 px-0.5"
      >
        카테고리
        <span aria-hidden className="text-danger">
          *
        </span>
        <span className="sr-only">(필수)</span>
      </span>
      <button
        ref={(node) => {
          triggerRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        type="button"
        aria-haspopup="dialog"
        aria-labelledby={`${id}-label ${id}-value`}
        aria-describedby={error ? `${id}-error` : undefined}
        onClick={openSheet}
        className={cn(
          "border-line bg-surface-primary rounded-12 focus-visible:border-line-focus flex h-13 w-full items-center gap-0.5 border px-4 text-left outline-none",
          error && "border-danger focus-visible:border-danger",
        )}
      >
        <span
          id={`${id}-value`}
          className={cn(
            "text-body-lg font-body-normal min-w-0 flex-1 truncate",
            value ? "text-fg-neutral" : "text-fg-disabled",
          )}
        >
          {value ? CATEGORY_META[value].label : "카테고리를 선택해주세요."}
        </span>
        <ArrowDownIcon aria-hidden className="text-icon-sub size-6 shrink-0" />
      </button>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-body-sm text-danger px-0.5">
          {error}
        </p>
      )}

      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        title="카테고리"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          triggerRef.current?.focus();
        }}
        action={
          <button type="button" aria-label="닫기" onClick={() => setOpen(false)}>
            <CloseIcon aria-hidden className="size-6" />
          </button>
        }
        footer={
          <Button
            fullWidth
            disabled={!draft}
            onClick={() => {
              if (draft) onChange(draft);
              setOpen(false);
            }}
          >
            선택완료
          </Button>
        }
      >
        <SheetOptionList
          label="카테고리"
          options={SHEET_ORDER.map((category) => ({
            value: category,
            label: CATEGORY_META[category].label,
          }))}
          selected={draft}
          onSelect={setDraft}
        />
      </BottomSheet>
    </div>
  );
}
