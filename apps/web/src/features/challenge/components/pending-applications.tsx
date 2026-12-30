"use client";

import Link from "next/link";

import { ArrowRightIcon, ImageFillIcon } from "@/shared/ui/icons";
import { SkeletonImage } from "@/shared/ui/skeleton-image";

import { usePendingApplications } from "../use-pending-applications";

/** "2026-12-01" → "12.01" */
const shortDate = (date: string) => date.slice(5).replace("-", ".");

/**
 * 마이페이지 "승인 대기 중인 신청"(위키 6.9, Figma `3982:21364`). 누르면 챌린지 상세로 간다.
 * 대기 중인 신청이 없을 때의 시안이 없어 묶음을 숨긴다.
 */
export default function PendingApplications() {
  const { data, isError, refetch } = usePendingApplications();
  if (!data && isError)
    return (
      <p className="text-body-sm text-fg-tertiary">
        승인 대기 중인 신청을 불러오지 못했어요.{" "}
        <button type="button" className="underline" onClick={() => void refetch()}>
          다시 시도
        </button>
      </p>
    );
  if (!data?.length) return null;

  return (
    <section aria-labelledby="pending-applications-title" className="flex flex-col gap-3">
      <h2 id="pending-applications-title" className="text-title-1 font-title text-fg-primary">
        승인 대기 중인 신청
      </h2>
      <ul className="flex flex-col gap-3">
        {data.map((item) => (
          <li key={item.participationId}>
            <Link
              href={`/challenges/${item.challengeId}`}
              className="border-line rounded-16 focus-visible:ring-line-focus flex items-center gap-3 border p-4 focus-visible:ring-2 focus-visible:outline-none"
            >
              <SkeletonImage
                src={item.coverImageUrl}
                className="rounded-12 bg-surface-tertiary size-9"
                fallback={
                  <span className="text-icon-disabled absolute inset-0 flex items-center justify-center">
                    <ImageFillIcon aria-hidden className="size-3" />
                  </span>
                }
              />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-body-sm font-title text-fg-primary truncate">
                  {item.title}
                </span>
                <span className="text-body-xs font-body-normal text-fg-secondary">
                  {shortDate(item.startDate)}~{shortDate(item.endDate)}
                </span>
              </span>
              <span className="text-body-sm font-body-normal text-fg-secondary flex shrink-0 items-center gap-2 py-1">
                승인 대기
                <ArrowRightIcon aria-hidden className="text-icon-sub size-4" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
