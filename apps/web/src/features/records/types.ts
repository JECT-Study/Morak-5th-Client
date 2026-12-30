export type MyRecords = {
  certificationRate: number | null;
  morakiStage: number | null;
  hasCertificationRecord: boolean;
  completedCount: number;
  midwayFailCount: number;
  /** 장작 상점에서 산 옷 중 입고 있는 옷의 그림 주소. 없으면 null */
  outfitImageUrl?: string | null;
};

export type MedalItem = {
  code: string;
  category: string;
  level: number;
  name: string;
  iconUrl: string | null;
};
export type MyMedals = {
  earnedCount: number;
  medals: (MedalItem & {
    threshold: number;
    description: string;
    earned: boolean;
    earnedAt: string | null;
  })[];
};
export type MedalCatalog = {
  categories: {
    category: string;
    name: string;
    medals: {
      code: string;
      level: number;
      threshold: number;
      description: string;
      iconUrl: string | null;
    }[];
  }[];
};
export type MemberRecord = {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
  role: string;
  certificationRate: number | null;
  approvedCount: number;
  totalCount: number;
  currentStreak: number;
  weeklyCount: number;
  recent: { certificationId: number; certDate: string; imageUrl: string | null }[];
};
/** GET /challenges/{id}/members/records 항목. 지난 인증 의무일이 없으면 certificationRate는 null이다. */
export type MemberRecordSummary = {
  userId: number;
  nickname: string;
  profileImageUrl: string | null;
  role: string;
  certificationRate: number | null;
  approvedCount: number;
  totalCount: number;
  currentStreak: number;
  lastCertifiedDate: string | null;
};
export type WoodBalance = { balance: number };
export type WoodLedger = {
  balance: number;
  transactions: {
    id: number;
    type: string;
    challengeTitle: string | null;
    amount: number;
    balanceAfter: number;
    createdAt: string;
  }[];
  nextCursor: number | null;
};
