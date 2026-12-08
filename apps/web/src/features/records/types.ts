export type MyRecords = {
  certificationRate: number | null;
  morakiStage: number | null;
  hasCertificationRecord: boolean;
  completedCount: number;
  midwayFailCount: number;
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
