import { type ChallengeCreateForm } from "@/features/challenge/create-schema";
import type { ChallengeView, MyParticipationPage } from "@/features/challenge/types";
import { ApiError, request } from "@/shared/api/client";

import { getInviteCode } from "./invite-code";

/** 챌린지 개설 결과. 백엔드 CreatedChallenge */
export type CreatedChallenge = { challengeId: number; inviteCode: string };

/**
 * 챌린지 개설. 대표 사진이 있으면 multipart(challenge JSON + coverImage), 없으면 JSON으로 보낸다.
 */
export const createChallenge = (
  body: ReturnType<typeof toCreateChallengeRequest>,
  coverImage?: File | null,
) => {
  if (!coverImage)
    return request<CreatedChallenge>("/api/challenges", { method: "POST", json: body });
  const formData = new FormData();
  // 백엔드 @RequestPart("challenge")가 JSON으로 읽도록 Content-Type을 붙인다.
  formData.append("challenge", new Blob([JSON.stringify(body)], { type: "application/json" }));
  formData.append("coverImage", coverImage);
  return request<CreatedChallenge>("/api/challenges", { method: "POST", formData });
};

export const toCreateChallengeRequest = (values: ChallengeCreateForm) => ({
  title: values.title,
  category: values.category,
  visibility: values.visibility,
  description: values.description,
  purpose: values.purpose || undefined,
  commonMission: values.commonMission,
  verificationRules: values.verificationRules,
  startDate: values.startDate,
  endDate: values.endDate,
  capacity: values.capacity,
  pointAmount: values.usePoint ? values.pointAmount : undefined,
  expectations: values.message || undefined,
});

/** 초대 코드로 챌린지 상세 조회. 합류하지 않는다(404 없는 코드, 410 종료, 429 여러 번 틀림) */
export const fetchChallengeByCode = (code: string) =>
  request<ChallengeView>(`/api/challenges/by-code/${encodeURIComponent(code)}`);

/**
 * 챌린지 상세. 일반 조회를 먼저 하고, 비공개라 볼 수 없는데(403) 초대 코드로 들어온 챌린지면 코드로 받는다.
 * 코드 조회는 종료·폐기된 챌린지에 410을 줘서, 코드를 먼저 쓰면 참여했던 사람도 종료 후 상세를 못 본다.
 */
export const fetchChallenge = async (id: string) => {
  try {
    return await request<ChallengeView>(`/api/challenges/${encodeURIComponent(id)}`);
  } catch (error) {
    const code = getInviteCode(id);
    if (code && error instanceof ApiError && error.status === 403)
      return fetchChallengeByCode(code);
    throw error;
  }
};

/**
 * 내 챌린지 목록. HOME(기본)은 참여 중인 챌린지 전체를 한 번에,
 * ARCHIVE(보관함)는 퇴장·완주·조기 종료·폐기된 챌린지를 최근 순으로 준다(기본 20개).
 * PENDING은 방장 승인을 기다리는 내 신청(모집 중·시작 보류 챌린지)을 최근 신청 순으로 전부 준다(페이지 없음).
 */
export const fetchMyParticipations = (
  status: "HOME" | "ARCHIVE" | "PENDING" = "HOME",
  cursor?: number,
) => {
  if (status === "HOME") return request<MyParticipationPage>("/api/users/me/participations");
  const query = new URLSearchParams({ status });
  if (cursor !== undefined) query.set("cursor", String(cursor));
  return request<MyParticipationPage>(`/api/users/me/participations?${query}`);
};
