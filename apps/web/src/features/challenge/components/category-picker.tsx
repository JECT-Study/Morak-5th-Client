import { CHALLENGE_CATEGORIES } from "@/features/challenge/create-schema";

type ChallengeCategory = (typeof CHALLENGE_CATEGORIES)[number];

/** 카테고리별 이름과 아이콘(Figma에서 내려받은 SVG, public/icons/category) */
export const CATEGORY_META: Record<ChallengeCategory, { label: string; icon: string }> = {
  EXERCISE: { label: "운동", icon: "/icons/category/exercise.svg" },
  STUDY: { label: "공부", icon: "/icons/category/study.svg" },
  CAREER: { label: "커리어", icon: "/icons/category/career.svg" },
  READING: { label: "독서", icon: "/icons/category/reading.svg" },
  LIFESTYLE: { label: "생활습관", icon: "/icons/category/lifestyle.svg" },
};
