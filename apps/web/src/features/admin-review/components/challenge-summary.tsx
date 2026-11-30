import { ChevronDown } from "lucide-react";
import Link from "next/link";

import { Button } from "@/shared/ui/button";

import type { ReviewChallengeSummary } from "../types";
import {
  tableClass,
  tableWrapClass,
  tbodyRowClass,
  tdClass,
  thClass,
  theadRowClass,
} from "./table-style";

/** 챌린지별 검수 현황(위키 D-2). 미검수·마감 지난 건수를 한눈에 보고, 그 챌린지의 미검수만 바로 열 수 있다. */
export default function ChallengeSummary({ summaries }: { summaries: ReviewChallengeSummary[] }) {
  if (summaries.length === 0) return null;

  return (
    <details className="group border-line-subtle rounded-12 border">
      <summary className="text-label-lg font-label-strong text-fg-primary hover:bg-surface-secondary rounded-12 flex cursor-pointer list-none items-center justify-between px-4 py-3 transition-colors [&::-webkit-details-marker]:hidden">
        챌린지별 검수 현황
        <ChevronDown
          aria-hidden
          className="text-icon-sub size-5 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className={`${tableWrapClass} mx-4 mb-4`}>
        <table className={tableClass}>
          <thead>
            <tr className={theadRowClass}>
              {["챌린지", "미검수", "마감 지남", "승인", "거절", "바로가기"].map((title) => (
                <th key={title} scope="col" className={thClass}>
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {summaries.map((item) => (
              <tr key={item.challengeId} className={tbodyRowClass}>
                <td className={`${tdClass} font-body-strong`}>{item.title}</td>
                <td className={tdClass}>{item.pendingCount}</td>
                <td
                  className={`${tdClass} ${item.overdueCount > 0 ? "text-danger font-body-strong" : ""}`}
                >
                  {item.overdueCount}
                </td>
                <td className={tdClass}>{item.approvedCount}</td>
                <td className={tdClass}>{item.rejectedCount}</td>
                <td className={tdClass}>
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/admin?challengeId=${item.challengeId}`}>미검수 보기</Link>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
