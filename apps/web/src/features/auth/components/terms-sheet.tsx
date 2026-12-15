"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";

import { useLogout } from "@/features/settings/use-account";
import { cn } from "@/shared/lib/utils";
import BottomSheet from "@/shared/ui/bottom-sheet";
import { Button } from "@/shared/ui/button";
import { CloseIcon } from "@/shared/ui/icons";

import type { TermsAgreementsRequest } from "../types";
import { useAgreeTerms } from "../use-agree-terms";

type TermKey = keyof TermsAgreementsRequest;

const TERMS: { key: TermKey; label: string; required: boolean; viewable: boolean; url?: string }[] =
  [
    { key: "age14OrOlder", label: "[필수] 만 14세 이상이에요", required: true, viewable: false },
    {
      key: "serviceTermsAgreed",
      label: "[필수] 이용약관",
      required: true,
      viewable: true,
      url: "/terms/service",
    },
    {
      key: "privacyAgreed",
      label: "[필수] 개인정보 수집 및 이용",
      required: true,
      viewable: true,
      url: "/terms/privacy",
    },
    {
      key: "photoCollectionAgreed",
      label: "[필수] 인증 사진 수집 및 이용",
      required: true,
      viewable: true,
      url: "/terms/photos",
    },
    // 시안의 "[선택] 이벤트 및 혜택 광고 알림 받기"는 서버 저장 항목이 없어 아직 넣지 않는다.
    {
      key: "marketingAgreed",
      label: "[선택] 광고 목적 개인정보 수집 및 동의",
      required: false,
      viewable: false,
    },
  ];

const NONE_AGREED: TermsAgreementsRequest = {
  age14OrOlder: false,
  serviceTermsAgreed: false,
  privacyAgreed: false,
  photoCollectionAgreed: false,
  marketingAgreed: false,
};

const DRAFT_KEY = "morak:terms-view-draft";

/**
 * 약관 동의 시트(Figma "Bottom sheet/Agree"). 가입 후 처음 한 번, 온보딩 전에 띄운다.
 * 필수 항목을 모두 체크해야 "선택완료"가 켜진다.
 * 바깥 누르기·Esc·끌어내리기로는 닫히지 않고, 닫기(X)는 가입을 그만두는 것이라 로그아웃한다.
 */
export default function TermsSheet() {
  const [agreed, setAgreed] = useState<TermsAgreementsRequest>(NONE_AGREED);
  const { agree, isPending, errorMessage } = useAgreeTerms();
  const { logout, isPending: isLeaving } = useLogout();

  useEffect(() => {
    const restore = () => {
      try {
        const saved = sessionStorage.getItem(DRAFT_KEY);
        if (!saved) return;
        sessionStorage.removeItem(DRAFT_KEY);
        const value: unknown = JSON.parse(saved);
        if (
          value &&
          typeof value === "object" &&
          Object.keys(NONE_AGREED).every(
            (key) => typeof (value as Record<string, unknown>)[key] === "boolean",
          )
        ) {
          setAgreed(value as TermsAgreementsRequest);
        }
      } catch {
        // 저장소 사용이 불가능하면 기본 선택 상태로 시작한다.
      }
    };
    window.addEventListener("pageshow", restore);
    Promise.resolve().then(restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  const allAgreed = TERMS.every(({ key }) => agreed[key]);
  const requiredAgreed = TERMS.every(({ key, required }) => !required || agreed[key]);

  const toggle = (key: TermKey) => setAgreed((prev) => ({ ...prev, [key]: !prev[key] }));
  const toggleAll = () =>
    setAgreed(
      Object.fromEntries(TERMS.map(({ key }) => [key, !allAgreed])) as TermsAgreementsRequest,
    );

  return (
    <BottomSheet
      open
      dismissible={false}
      title="서비스 이용약관"
      action={
        <button
          type="button"
          aria-label="닫기"
          disabled={isLeaving}
          onClick={logout}
          className="text-fg-neutral flex size-[34px] shrink-0 items-center justify-center"
        >
          <CloseIcon aria-hidden className="size-6" />
        </button>
      }
    >
      <div className="mt-2 flex flex-col gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={allAgreed}
          onClick={toggleAll}
          className={cn(
            "rounded-12 flex items-center gap-2.5 px-3 py-4 text-left transition-colors",
            allAgreed ? "bg-surface-brand-subtle" : "bg-surface-secondary",
          )}
        >
          <CheckMark checked={allAgreed} large />
          <span
            className={cn(
              "text-title-1 font-title flex-1",
              allAgreed ? "text-fg-brand" : "text-fg-neutral",
            )}
          >
            약관 전체 동의
          </span>
        </button>

        <ul className="flex flex-col px-3">
          {TERMS.map(({ key, label, viewable, url }) => (
            <li key={key} className="flex min-h-12 items-center justify-between gap-2">
              <button
                type="button"
                role="checkbox"
                aria-checked={agreed[key]}
                onClick={() => toggle(key)}
                className="flex min-h-12 min-w-0 flex-1 items-center gap-2 py-2 text-left"
              >
                <CheckMark checked={agreed[key]} />
                <span className="text-body-lg font-body-normal text-fg-neutral">{label}</span>
              </button>
              {viewable && url && (
                <a
                  href={url}
                  aria-label={`${label.replace(/^\[(필수|선택)\] /, "")} 보기`}
                  onClick={(event) => {
                    try {
                      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(agreed));
                    } catch {
                      // 저장소가 차단되면 별도 탭에서 열어 현재 선택을 유지한다.
                      event.currentTarget.target = "_blank";
                    }
                  }}
                  className="text-body-md text-fg-tertiary shrink-0 py-3"
                >
                  보기
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>

      {errorMessage && (
        <p role="alert" className="text-label-sm text-danger">
          {errorMessage}
        </p>
      )}

      <div className="pt-5 pb-2">
        <Button fullWidth disabled={!requiredAgreed || isPending} onClick={() => agree(agreed)}>
          선택완료
        </Button>
      </div>
    </BottomSheet>
  );
}

/** Figma "Checkmark/Ghost": 상자 없이 체크 표시만, 꺼지면 회색·켜지면 브랜드색. */
function CheckMark({ checked, large = false }: { checked: boolean; large?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "rounded-4 flex shrink-0 items-center justify-center",
        large ? "size-6" : "size-5",
        checked ? "text-fg-brand" : "text-icon-sub",
      )}
    >
      <Check className={large ? "size-[18px]" : "size-3.5"} strokeWidth={large ? 2.4 : 1.9} />
    </span>
  );
}
