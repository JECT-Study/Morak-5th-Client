"use client";

import { Inbox } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { ApiError } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import { Chip } from "@/shared/ui/chip";
import { Skeleton } from "@/shared/ui/skeleton";

import { isAccessError, useReviewChallenges, useReviewList } from "../api";
import type { ReviewStatusFilter } from "../types";
import {
  formatCertDate,
  formatDateTime,
  isOverdue,
  nicknameLabel,
  parseFilters,
  STATUS_FILTER_OPTIONS,
} from "../utils";
import AccessDenied from "./access-denied";
import AdminCard from "./admin-card";
import ChallengeSummary from "./challenge-summary";
import OverdueBadge from "./overdue-badge";
import StatusBadge from "./status-badge";
import {
  tableClass,
  tableWrapClass,
  tbodyRowClass,
  tdClass,
  thClass,
  theadRowClass,
} from "./table-style";

const controlClass =
  "border-line bg-surface-primary text-body-md font-body-normal text-fg-primary rounded-8 focus-visible:ring-line-focus h-10 border px-3 focus-visible:ring-2 focus-visible:outline-none";

/** 검수 목록(Figma "검수 목록 → 검수할 인증 선택"). 필터는 URL 쿼리에 두어 상세에서 돌아와도 유지된다. */
export default function ReviewList() {
  const searchParams = useSearchParams();
  const filters = parseFilters(searchParams);
  const list = useReviewList(filters);

  if (isAccessError(list.error)) {
    return (
      <AccessDenied unauthenticated={list.error instanceof ApiError && list.error.status === 401} />
    );
  }

  const query = searchParams.toString();
  const detailQuery = query ? `?${query}` : "";

  return (
    <AdminCard
      header={
        <>
          <h1 className="text-title-2 font-title text-fg-primary">인증 검수</h1>
        </>
      }
    >
      <p className="text-body-md font-body-normal text-fg-secondary">
        포인트 공개 챌린지에 제출된 인증을 확인해 주세요.
      </p>

      {list.data && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="전체 미검수" value={list.data.pendingCount} />
          <StatCard
            label="마감 지난 미검수"
            value={list.data.overdueCount}
            tone={list.data.overdueCount > 0 ? "danger" : "default"}
          />
          <StatCard label="조회 결과" value={list.data.totalCount} />
        </div>
      )}

      <SummaryPanel />

      {/* URL이 바뀌면 폼 입력값도 그 값으로 다시 시작한다. */}
      <FilterForm key={query} initial={filters} />

      {list.isPending ? (
        <div aria-busy="true" aria-label="목록을 불러오는 중" className="flex flex-col gap-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <Skeleton key={row} className="rounded-8 h-12 w-full" />
          ))}
        </div>
      ) : list.isError ? (
        <div className="flex flex-col items-start gap-2">
          <p className="text-body-md text-danger">목록을 불러오지 못했어요.</p>
          <Button size="sm" variant="outline" onClick={() => list.refetch()}>
            다시 시도
          </Button>
        </div>
      ) : (
        <>
          <div className={tableWrapClass}>
            <table className={tableClass}>
              <thead>
                <tr className={theadRowClass}>
                  {[
                    "챌린지",
                    "제출자",
                    "인증 날짜",
                    "제출 시각",
                    "검수 마감",
                    "검수 상태",
                    "확인",
                  ].map((title) => (
                    <th key={title} scope="col" className={thClass}>
                      {title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.data.items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-fg-tertiary px-4 py-12 text-center">
                      <Inbox aria-hidden className="text-icon-sub mx-auto mb-2 size-8" />
                      조건에 맞는 인증이 없어요.
                    </td>
                  </tr>
                ) : (
                  list.data.items.map((item) => (
                    <tr key={item.certificationId} className={tbodyRowClass}>
                      <td className={`${tdClass} font-body-strong`}>{item.challengeTitle}</td>
                      <td className={tdClass}>{nicknameLabel(item.submitterNickname)}</td>
                      <td className={`${tdClass} text-fg-secondary whitespace-nowrap`}>
                        {formatCertDate(item.certDate)}
                      </td>
                      <td className={`${tdClass} text-fg-secondary whitespace-nowrap`}>
                        {formatDateTime(item.submittedAt)}
                      </td>
                      <td className={`${tdClass} text-fg-secondary whitespace-nowrap`}>
                        {formatDateTime(item.reviewDueAt)}
                      </td>
                      <td className={`${tdClass} whitespace-nowrap`}>
                        <StatusBadge status={item.status} />
                        {isOverdue(item.status, item.reviewDueAt) && <OverdueBadge />}
                      </td>
                      <td className={tdClass}>
                        <Button
                          asChild
                          size="sm"
                          variant={item.status === "PENDING" ? "primary" : "outline"}
                        >
                          <Link href={`/admin/${item.certificationId}${detailQuery}`}>
                            {item.status === "PENDING" ? "검수하기" : "결과 보기"}
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {list.data.totalCount > list.data.items.length && (
            <p className="text-body-md font-body-normal text-fg-secondary">
              조회 {list.data.totalCount}건 중 앞의 {list.data.items.length}건만 보여요.
            </p>
          )}
        </>
      )}

      <p className="text-label-md font-label-normal text-fg-tertiary">
        운영진 검수 대상에는 해당 챌린지의 방장·부방장 인증도 포함돼요.
      </p>
    </AdminCard>
  );
}

function StatCard({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number;
  tone?: "default" | "danger";
}) {
  return (
    <div
      className={`rounded-12 flex flex-col gap-1 p-4 ${
        tone === "danger" ? "bg-surface-danger-subtle" : "bg-surface-secondary"
      }`}
    >
      <span className="text-label-md font-label-normal text-fg-secondary">{label}</span>
      <span
        className={`text-title-3 font-title tabular-nums ${
          tone === "danger" ? "text-danger" : "text-fg-primary"
        }`}
      >
        {value.toLocaleString("ko-KR")}
        <span className="text-body-md font-body-normal text-fg-secondary ml-1">건</span>
      </span>
    </div>
  );
}

/** 챌린지별 검수 현황. 필터 선택지와 같은 응답이라 한 번만 받는다. */
function SummaryPanel() {
  const summaries = useReviewChallenges();
  return summaries.data ? <ChallengeSummary summaries={summaries.data} /> : null;
}

function FilterForm({ initial }: { initial: ReturnType<typeof parseFilters> }) {
  const router = useRouter();
  const challenges = useReviewChallenges();
  const [certDate, setCertDate] = useState(initial.certDate ?? "");
  const [challengeId, setChallengeId] = useState(
    initial.challengeId ? String(initial.challengeId) : "",
  );
  const [status, setStatus] = useState<ReviewStatusFilter>(initial.status);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (certDate) params.set("certDate", certDate);
    if (challengeId) params.set("challengeId", challengeId);
    if (status !== "PENDING") params.set("status", status);
    const query = params.toString();
    router.replace(query ? `/admin?${query}` : "/admin");
  };

  return (
    <form
      onSubmit={submit}
      className="bg-surface-secondary rounded-12 flex flex-wrap items-end gap-4 p-4"
    >
      <label className="text-label-md font-label-normal text-fg-secondary flex flex-col gap-1">
        인증 날짜
        <input
          type="date"
          value={certDate}
          onChange={(event) => setCertDate(event.target.value)}
          className={controlClass}
        />
      </label>
      <label className="text-label-md font-label-normal text-fg-secondary flex flex-col gap-1">
        챌린지
        <select
          value={challengeId}
          onChange={(event) => setChallengeId(event.target.value)}
          className={`${controlClass} min-w-40`}
        >
          <option value="">전체 챌린지</option>
          {challenges.data?.map((option) => (
            <option key={option.challengeId} value={option.challengeId}>
              {option.title}
            </option>
          ))}
        </select>
      </label>
      <div role="group" aria-label="검수 상태" className="flex flex-col gap-1">
        <span className="text-label-md font-label-normal text-fg-secondary">검수 상태</span>
        <div className="flex h-10 items-center gap-2">
          {STATUS_FILTER_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              selected={status === option.value}
              onClick={() => setStatus(option.value)}
              className="bg-surface-primary"
            >
              {option.label}
            </Chip>
          ))}
        </div>
      </div>
      <Button type="submit" size="md" className="ml-auto">
        조회
      </Button>
    </form>
  );
}
