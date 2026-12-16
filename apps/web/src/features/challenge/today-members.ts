import type { ChallengeView, MyChallengeCardData } from "./types";

/** 홈 카드 "오늘 인증한 팀원" 한 칸 */
export type TodayMember = {
  key: string;
  userId?: number;
  submittedAt?: string;
  /** "나" 또는 닉네임. 팀원 목록을 못 받았으면 null(이름 줄을 비운다) */
  name: string | null;
  /** 오늘 승인된 인증 사진. 없으면 빈 아바타 */
  imageUrl: string | null;
  /** 인증 시각("6:12분") · "인증 전" · "인증완료" · "승인대기" · "???" */
  label: string;
  /** 승인 대기 카드라 잠금 아이콘을 보인다 */
  locked: boolean;
};

type Participant = NonNullable<ChallengeView["participants"]>[number];

/**
 * "2026-10-05T06:12:00+09:00" → "6:12분"(시안 표기).
 * 서버가 KST 오프셋을 붙여 준다고 보고 문자열에서 꺼낸다(서버 렌더링 시간대와 무관하게 같게 나온다).
 */
export const formatMemberTime = (submittedAt: string) => {
  const [hour, minute] = submittedAt.slice(11, 16).split(":");
  return `${Number(hour)}:${minute}분`;
};

/**
 * 카드에 보일 팀원 칸. 나를 맨 앞에, 그다음 오늘 인증한 순, 나머지 순으로 둔다.
 * - 이름은 상세(GET /challenges/{id})의 participants로 채운다. 홈 응답에는 팀원 이름이 없다.
 * - participants가 없으면(불러오는 중·실패) 이름 없이 승인 사진 칸, 제출했지만 판정 전인 칸("인증완료"),
 *   남은 빈칸("인증 전")을 certifiedCount·targetCount로 맞춰 보인다.
 * - 오늘 인증했지만 아직 판정 전인 내 인증은 사진이 오지 않아(승인된 사진만 옴) "인증완료"로 표시한다.
 */
export const buildTodayMembers = (
  challenge: MyChallengeCardData,
  participants: Participant[] | undefined,
  myUserId: number | undefined,
): TodayMember[] => {
  if (challenge.phase === "PENDING_APPROVAL") {
    const others = (participants ?? []).filter((p) => p.userId !== myUserId);
    return [
      { key: "me", name: "나", imageUrl: null, label: "승인대기", locked: true },
      ...others.map((p) => ({
        key: String(p.userId),
        name: p.nickname ?? "알 수 없음",
        imageUrl: null,
        label: "???",
        locked: true,
      })),
    ];
  }

  const photos = challenge.todayCertifications?.photos ?? [];
  const photoOf = new Map(photos.map((photo) => [photo.memberId, photo]));
  if (!participants) {
    const certifiedCount = Math.max(
      challenge.todayCertifications?.certifiedCount ?? 0,
      photos.length,
    );
    const submittedCount = certifiedCount - photos.length;
    const pendingCount = Math.max(
      (challenge.todayCertifications?.targetCount ?? 0) - certifiedCount,
      0,
    );
    return [
      ...photos.map((photo) => ({
        key: String(photo.memberId),
        userId: photo.memberId,
        submittedAt: photo.certifiedAt,
        name: photo.memberId === myUserId ? "나" : null,
        imageUrl: photo.imageUrl,
        label: formatMemberTime(photo.certifiedAt),
        locked: false,
      })),
      ...Array.from({ length: submittedCount }, (_, index) => ({
        key: `submitted-${index}`,
        name: null,
        imageUrl: null,
        label: "인증완료",
        locked: false,
      })),
      ...Array.from({ length: pendingCount }, (_, index) => ({
        key: `pending-${index}`,
        name: null,
        imageUrl: null,
        label: "인증 전",
        locked: false,
      })),
    ];
  }

  const certifiedOrder = new Map(photos.map((photo, index) => [photo.memberId, index]));
  const rank = (p: Participant) =>
    p.userId === myUserId ? -1 : (certifiedOrder.get(p.userId) ?? photos.length);

  return [...participants]
    .sort((a, b) => rank(a) - rank(b))
    .map((p) => {
      const isMe = p.userId === myUserId;
      const photo = photoOf.get(p.userId);
      const submitted = isMe && challenge.myTodayStatus !== null;
      return {
        key: String(p.userId),
        userId: photo ? p.userId : undefined,
        submittedAt: photo?.certifiedAt,
        name: isMe ? "나" : (p.nickname ?? "알 수 없음"),
        imageUrl: photo?.imageUrl ?? null,
        label: photo ? formatMemberTime(photo.certifiedAt) : submitted ? "인증완료" : "인증 전",
        locked: false,
      };
    });
};
