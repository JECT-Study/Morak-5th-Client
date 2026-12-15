import type { TermsAgreementsRequest } from "./types";

const DRAFT_KEY = "morak:terms-view-draft";

export const NONE_AGREED: TermsAgreementsRequest = {
  age14OrOlder: false,
  serviceTermsAgreed: false,
  privacyAgreed: false,
  photoCollectionAgreed: false,
  marketingAgreed: false,
};

const KEYS = Object.keys(NONE_AGREED) as (keyof TermsAgreementsRequest)[];

/** 가입을 마치거나 로그아웃할 때 이전 선택을 버린다. */
export function clearTermsDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // 저장소에 접근할 수 없어도 가입과 로그아웃은 계속한다.
  }
}

/** 약관 원문을 보러 가기 전 선택을 임시 저장한다. 원문 화면으로 이동하면 시트가 사라지기 때문이다. */
export function saveTermsDraft(agreed: TermsAgreementsRequest) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(agreed));
  } catch {
    // 저장소가 막혀 있으면 돌아왔을 때 선택이 초기화된다.
  }
}

/** 저장해 둔 선택을 한 번만 꺼낸다. 형식이 맞지 않으면 버리고, 약관 키만 골라 담는다. */
export function takeTermsDraft(): TermsAgreementsRequest | null {
  try {
    const saved = sessionStorage.getItem(DRAFT_KEY);
    if (!saved) return null;
    sessionStorage.removeItem(DRAFT_KEY);
    const value: unknown = JSON.parse(saved);
    if (!value || typeof value !== "object") return null;
    const record = value as Record<string, unknown>;
    if (!KEYS.every((key) => typeof record[key] === "boolean")) return null;
    return Object.fromEntries(KEYS.map((key) => [key, record[key]])) as TermsAgreementsRequest;
  } catch {
    return null;
  }
}
