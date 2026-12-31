"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

import { AddIcon, CloseIcon } from "@/shared/ui/icons";
import { LabelOption } from "@/shared/ui/required-mark";

/** 백엔드가 받는 대표 사진 규격(ChallengeCoverImages): JPG·PNG·WEBP, 5MB 이하 */
const ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_BYTES = 5 * 1024 * 1024;

type CoverImagePickerProps = {
  value: File | null;
  onChange: (file: File | null) => void;
};

/**
 * 챌린지 만들기의 대표 사진(선택). Figma "Representative Image": 64px 점선 칸(+) 아래 제목·설명.
 * 고른 뒤에는 같은 칸에 미리보기를 보이고 오른쪽 위 X로 지운다.
 * 앱(웹뷰)에서는 파일 선택이 기기 카메라·앨범 선택으로 열린다(사진 권한 팝업은 기기가 띄운다).
 */
export default function CoverImagePicker({ value, onChange }: CoverImagePickerProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  // 고른 파일의 미리보기 주소. 파일이 바뀌거나 화면을 떠나면 이전 주소를 해제한다.
  const previewUrl = useMemo(() => (value ? URL.createObjectURL(value) : null), [value]);
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const pick = (file: File | undefined) => {
    // 같은 파일을 다시 골라도 change가 일어나도록 비운다.
    if (inputRef.current) inputRef.current.value = "";
    if (!file) return;
    if (!ACCEPT.split(",").includes(file.type)) {
      setError("JPG, PNG, WEBP 사진만 올릴 수 있어요.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("대표 사진은 5MB 이하로 올려 주세요.");
      return;
    }
    setError(null);
    onChange(file);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="relative size-16">
        <button
          type="button"
          aria-labelledby={`${inputId}-label`}
          aria-describedby={`${inputId}-description`}
          onClick={() => inputRef.current?.click()}
          className={`rounded-20 text-icon-sub focus-visible:ring-line-focus flex size-full items-center justify-center overflow-hidden focus-visible:ring-2 focus-visible:outline-none ${
            previewUrl ? "" : "border-line border border-dashed"
          }`}
        >
          {previewUrl ? (
            <>
              {/* 사용자가 고른 로컬 파일 미리보기라 next/image 최적화를 거치지 않는다. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewUrl} alt="고른 대표 사진" className="size-full object-cover" />
            </>
          ) : (
            <AddIcon aria-hidden className="size-6" />
          )}
        </button>
        {previewUrl && (
          <button
            type="button"
            aria-label="대표 사진 지우기"
            onClick={() => onChange(null)}
            className="bg-surface-inverse/60 text-fg-inverse rounded-max focus-visible:ring-line-focus absolute -top-1 -right-1 flex size-5 items-center justify-center after:absolute after:-inset-3 after:content-[''] focus-visible:ring-2 focus-visible:outline-none"
          >
            <CloseIcon aria-hidden className="size-3" />
          </button>
        )}
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={ACCEPT}
          tabIndex={-1}
          aria-hidden
          className="sr-only"
          onChange={(event) => pick(event.target.files?.[0])}
        />
      </div>
      <div className="flex flex-col gap-1 px-0.5">
        <p
          id={`${inputId}-label`}
          className="text-label-lg font-title text-fg-neutral flex items-center gap-0.5"
        >
          대표 사진
          <LabelOption>(선택)</LabelOption>
        </p>
        <p
          id={`${inputId}-description`}
          className="text-body-md font-body-normal text-fg-secondary"
        >
          모임에 대표할 사진을 등록해주세요
        </p>
      </div>
      {error && (
        <p role="alert" className="text-body-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
