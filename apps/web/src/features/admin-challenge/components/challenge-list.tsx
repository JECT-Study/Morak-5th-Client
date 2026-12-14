"use client";

import { Inbox } from "lucide-react";
import { useState } from "react";

import { isAccessError } from "@/features/admin-review/api";
import AccessDenied from "@/features/admin-review/components/access-denied";
import AdminCard from "@/features/admin-review/components/admin-card";
import {
  tableClass,
  tableWrapClass,
  tbodyRowClass,
  tdClass,
  thClass,
  theadRowClass,
} from "@/features/admin-review/components/table-style";
import { formatCertDate } from "@/features/admin-review/utils";
import { ApiError } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import { confirmCopy, type ChallengeAction } from "../actions";
import { useAdminChallenges, useChallengeAction } from "../api";
import type { AdminChallenge } from "../types";
import ConfirmDialog from "./confirm-dialog";

const statusText = ({ status, earlyEnded }: AdminChallenge) => {
  if (status === "IN_PROGRESS") return "진행 중";
  return earlyEnded ? "조기 종료" : "결과 확정 대기";
};

const errorMessage = (error: unknown) => {
  if (!error) return null;
  if (error instanceof ApiError && error.code === "CHALLENGE_PENDING_CERTIFICATIONS") {
    return "검수 대기 인증이 있어요. 먼저 승인하거나 거절해 주세요.";
  }
  if (error instanceof ApiError && error.status === 409) {
    return "지금은 처리할 수 없는 상태예요. 목록에서 상태를 확인해 주세요.";
  }
  return "처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
};

export default function ChallengeList() {
  const list = useAdminChallenges();
  const run = useChallengeAction();
  const [target, setTarget] = useState<{
    challenge: AdminChallenge;
    action: ChallengeAction;
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (isAccessError(list.error)) {
    return (
      <AccessDenied unauthenticated={list.error instanceof ApiError && list.error.status === 401} />
    );
  }

  const close = () => {
    setTarget(null);
    run.reset();
  };

  const open = (challenge: AdminChallenge, action: ChallengeAction) => {
    setNotice(null);
    setTarget({ challenge, action });
  };

  const confirm = () => {
    if (!target) return;
    const { challenge, action } = target;
    run.mutate(
      { challengeId: challenge.challengeId, action },
      {
        onSuccess: ({ ended }) => {
          if (action === "finish") {
            setNotice(
              ended
                ? `${challenge.title} 챌린지를 끝내고 정산했어요.`
                : `${challenge.title} 챌린지의 정산이 아직 안 끝났어요. 서버 배치가 다시 시도해요.`,
            );
          }
          close();
        },
      },
    );
  };

  const copy = target && confirmCopy(target.action, target.challenge);

  return (
    <AdminCard header={<h1 className="text-title-2 font-title text-fg-primary">챌린지 관리</h1>}>
      <p className="text-body-md font-body-normal text-fg-secondary">
        챌린지를 설정한 기간의 마지막 날로 옮기고, 끝내서 바로 정산할 수 있어요. 정산이 끝난
        챌린지는 목록에 없어요.
      </p>

      {notice && (
        <p
          role="status"
          className="bg-surface-secondary rounded-8 text-body-md text-fg-primary p-3"
        >
          {notice}
        </p>
      )}

      {list.isPending ? (
        <div aria-busy="true" aria-label="목록을 불러오는 중" className="flex flex-col gap-2">
          {[0, 1, 2].map((row) => (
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
        <div className={tableWrapClass}>
          <table className={tableClass}>
            <thead>
              <tr className={theadRowClass}>
                {["챌린지", "상태", "기간", "참여 인원", "참여 포인트", "관리"].map((title) => (
                  <th key={title} scope="col" className={thClass}>
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-fg-tertiary px-4 py-12 text-center">
                    <Inbox aria-hidden className="text-icon-sub mx-auto mb-2 size-8" />
                    진행 중인 챌린지가 없어요.
                  </td>
                </tr>
              ) : (
                list.data.map((challenge) => (
                  <tr key={challenge.challengeId} className={tbodyRowClass}>
                    <td className={`${tdClass} font-body-strong`}>{challenge.title}</td>
                    <td className={`${tdClass} whitespace-nowrap`}>{statusText(challenge)}</td>
                    <td className={`${tdClass} text-fg-secondary whitespace-nowrap`}>
                      {formatCertDate(challenge.startDate)} ~ {formatCertDate(challenge.endDate)}
                    </td>
                    <td className={`${tdClass} tabular-nums`}>{challenge.currentCount}명</td>
                    <td className={`${tdClass} tabular-nums`}>
                      {challenge.pointAmount.toLocaleString("ko-KR")}P
                    </td>
                    <td className={`${tdClass} whitespace-nowrap`}>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!challenge.movable}
                          onClick={() => open(challenge, "last-day")}
                        >
                          마지막 날로
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!challenge.finishable}
                          onClick={() => open(challenge, "finish")}
                        >
                          끝내기
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={target !== null}
        title={copy?.title ?? ""}
        description={copy?.description}
        warning={copy?.warning ?? ""}
        confirmLabel={copy?.confirmLabel ?? ""}
        submitting={run.isPending}
        errorMessage={errorMessage(run.error)}
        onConfirm={confirm}
        onCancel={close}
      />
    </AdminCard>
  );
}
