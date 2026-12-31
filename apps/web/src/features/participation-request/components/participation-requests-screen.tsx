"use client";

import { useParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { ManageChallengePicker } from "@/features/challenge/components/manage-challenge-picker";
import { useChallenge } from "@/features/challenge/use-challenge";
import { ApiError } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { Skeleton } from "@/shared/ui/skeleton";
import { Toast, useToast } from "@/shared/ui/toast";

import type { ParticipationRequest, RequestAction } from "../types";
import {
  useDecideParticipationRequest,
  useParticipationRequests,
} from "../use-participation-requests";
import { PendingRequestCard, ProcessedRequestCard } from "./request-card";

/** 처리 실패 문구. 409는 목록이 바뀐 경우라 다시 불러온 목록을 보여 준다. */
const errorMessage = (error: Error) => {
  if (error instanceof ApiError) {
    if (error.code === "PARTICIPATION_CHALLENGE_FULL") return "정원이 가득 차서 승인할 수 없어요.";
    if (error.status === 409) return "신청 상태가 바뀌었어요. 목록을 다시 확인해 주세요.";
    if (error.status === 403) return "방장만 신청을 처리할 수 있어요.";
  }
  return "처리하지 못했어요. 다시 시도해 주세요.";
};

const listErrorMessage = (error: Error) =>
  error instanceof ApiError && error.status === 403
    ? "방장만 볼 수 있어요."
    : "신청 목록을 불러오지 못했어요.";

const tabClass = "font-title data-[state=active]:font-title";

/** 탭 이름 뒤 건수. 시안처럼 0건이면 붙이지 않는다. */
const countLabel = (items: ParticipationRequest[]) => (items.length > 0 ? ` ${items.length}` : "");

type Decision = { request: ParticipationRequest; action: "approve" | "reject" };

/**
 * 방장 전용 참여 신청 관리. Figma 대기중 `7132:30515`, 처리 완료 `7084:29231`, 빈 상태 `7255:36040`.
 * - 위 챌린지 카드로 내가 방장인 다른 모집 중 챌린지로 바꿀 수 있다.
 * - 대기중: 승인 대기 + 확인 전 무효 신청. 승인·거절은 확인 팝업을 거치고 끝나면 토스트로 알린다.
 * - 처리 완료: 승인(참여 확정)·거절한 신청.
 * 거절 사유 시트(`7084:28765`)는 서버 거절 API가 사유를 받지 않아 보류한다(be-handoff).
 */
export default function ParticipationRequestsScreen() {
  const { id } = useParams<{ id: string }>();
  const challengeQuery = useChallenge(id);
  const challenge = challengeQuery.data;
  const toast = useToast();
  const pendingList = useParticipationRequests(id, "PENDING");
  const approvedList = useParticipationRequests(id, "ACTIVE");
  const rejectedList = useParticipationRequests(id, "REJECTED");
  const decide = useDecideParticipationRequest(id);
  const [decision, setDecision] = useState<Decision | null>(null);

  const run = (request: ParticipationRequest, action: RequestAction) =>
    decide.mutate(
      { participationId: request.participationId, action },
      {
        onSuccess: () => {
          const name = request.applicant.nickname;
          if (action === "approve") toast.show(`${name}님의 참여 신청이 승인 됐습니다.`);
          if (action === "reject") toast.show(`${name}님의 참여 신청이 거절 됐습니다.`);
        },
        onSettled: () => setDecision(null),
      },
    );

  const pendingItems = pendingList.data?.items ?? [];
  // 처리 완료는 최근에 신청한 순으로 보여 준다(서버는 오래된 순).
  const processedItems = [
    ...(approvedList.data?.items ?? []),
    ...(rejectedList.data?.items ?? []),
  ].sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
  const pointAmount = challenge?.pointAmount ?? 0;
  const processedLoaded = approvedList.data && rejectedList.data;

  return (
    <Tabs defaultValue="pending" className="flex flex-1 flex-col">
      <ManageChallengePicker
        challengeId={id}
        current={challenge}
        detail={pendingList.data ? `신청 대기 ${pendingItems.length}명` : undefined}
        roles={["HOST"]}
        statuses={["RECRUITING", "START_HELD"]}
        hrefFor={(next) => `/challenges/${next}/manage/requests`}
        onRetry={challengeQuery.isError ? () => void challengeQuery.refetch() : undefined}
      />
      <TabsList className="px-4">
        <TabsTrigger value="pending" className={tabClass}>
          대기중{countLabel(pendingItems)}
        </TabsTrigger>
        <TabsTrigger value="processed" className={tabClass}>
          처리 완료{processedLoaded ? countLabel(processedItems) : ""}
        </TabsTrigger>
      </TabsList>

      {decide.isError && (
        <p role="alert" className="text-label-sm text-danger px-4 pt-3">
          {errorMessage(decide.error)}
        </p>
      )}

      <TabsContent value="pending" className="flex flex-1 flex-col">
        <RequestList
          query={pendingList}
          empty={{
            title: "신청한 팀원이 없어요!",
            description: "새로운 참여자가 있을 경우\n확인할 수 있어요",
          }}
          items={pendingItems}
          render={(request) => (
            <PendingRequestCard
              key={request.participationId}
              request={request}
              pending={decide.isPending}
              onApprove={() => setDecision({ request, action: "approve" })}
              onReject={() => setDecision({ request, action: "reject" })}
              onConfirmInvalid={() => run(request, "confirm-invalid")}
            />
          )}
        />
      </TabsContent>

      <TabsContent value="processed" className="flex flex-1 flex-col">
        <RequestList
          query={{
            isPending: approvedList.isPending || rejectedList.isPending,
            error: approvedList.error ?? rejectedList.error,
            refetch: () => Promise.all([approvedList.refetch(), rejectedList.refetch()]),
            isRefetching: approvedList.isRefetching || rejectedList.isRefetching,
          }}
          empty={{ title: "처리한 신청이 없어요." }}
          items={processedItems}
          render={(request) => (
            <ProcessedRequestCard key={request.participationId} request={request} />
          )}
        />
      </TabsContent>

      {/* TODO: 문구는 PM 확인 전 임시 */}
      <ConfirmDialog
        open={decision !== null}
        onOpenChange={(open) => !open && !decide.isPending && setDecision(null)}
        title={
          decision?.action === "reject"
            ? `${decision.request.applicant.nickname}님의 참여 신청을 거절할까요?`
            : `${decision?.request.applicant.nickname ?? ""}님의 참여 신청을 승인할까요?`
        }
        description={
          decision?.action === "reject"
            ? `거절하면 신청자에게 알림이 가요.${pointAmount > 0 ? " 걸어 둔 참여 포인트는 전액 돌려줘요." : ""}`
            : "승인하면 신청자에게 알림이 가고, 참여가 바로 확정돼요."
        }
        confirmLabel={decision?.action === "reject" ? "거절하기" : "승인하기"}
        onConfirm={() => decision && run(decision.request, decision.action)}
        pending={decide.isPending}
      />

      <Toast message={toast.message} />
    </Tabs>
  );
}

type RequestListProps = {
  query: { isPending: boolean; error: Error | null; refetch: () => unknown; isRefetching: boolean };
  items: ParticipationRequest[];
  empty: { title: string; description?: string };
  render: (request: ParticipationRequest) => ReactNode;
};

function RequestList({ query, items, empty, render }: RequestListProps) {
  if (query.isPending) {
    return (
      <div
        aria-busy="true"
        aria-label="신청 목록을 불러오는 중"
        className="flex flex-col gap-4 px-4 pt-6"
      >
        {[0, 1].map((key) => (
          <Skeleton key={key} className="rounded-12 h-40" />
        ))}
      </div>
    );
  }
  if (query.error) {
    const retryable = !(query.error instanceof ApiError && query.error.status === 403);
    return (
      <div className="flex flex-col items-center gap-4 px-4 py-16">
        <p className="text-body-md font-body-normal text-fg-tertiary">
          {listErrorMessage(query.error)}
        </p>
        {retryable && (
          <Button
            variant="outline"
            size="md"
            onClick={() => query.refetch()}
            disabled={query.isRefetching}
          >
            다시 시도
          </Button>
        )}
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-[5px] px-4 pt-34 pb-16 text-center break-keep">
        <p className="text-title-1 font-title text-fg-primary">{empty.title}</p>
        {empty.description && (
          <p className="text-body-lg font-body-normal text-fg-secondary whitespace-pre-line">
            {empty.description}
          </p>
        )}
      </div>
    );
  }
  return <ul className="flex flex-col gap-4 px-4 pt-6 pb-8">{items.map(render)}</ul>;
}
