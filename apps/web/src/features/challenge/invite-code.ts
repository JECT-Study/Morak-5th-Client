/**
 * 챌린지별 초대 코드를 기억한다(챌린지 id → 코드). 두 곳에서 쓴다.
 * 1) 코드로 들어온 사람: 비공개 챌린지는 참여 전이면 일반 상세 조회(GET /challenges/{id})가 403이라,
 *    코드로 상세를 다시 받고(by-code) 신청할 때도 코드를 함께 보낸다.
 * 2) 챌린지를 연 방장·코드로 들어온 사람: 공유하기에서 초대 링크·코드를 만든다.
 *    코드는 개설 응답에만 오고 서버에서 다시 읽을 방법이 없어서(BE 협의 중, status.md) 이 기기에 남겨 둔다.
 *    그래서 앱을 껐다 켜도 이어지게 localStorage에 둔다. 못 쓰면 메모리에만 둔다.
 */
const KEY = "morak:invite-codes";
const memory = new Map<string, string>();

/** 코드를 서버가 받는 형식(영문 대문자·숫자)으로 맞춘다. 링크·입력창에서 소문자가 올 수 있다(위키 D-41). */
export const normalizeInviteCode = (code: string) => code.trim().toUpperCase();

/** 서버 InviteCodePolicy와 같은 형식: 영문 대문자·숫자 6자리. */
export const INVITE_CODE_LENGTH = 6;

/** 입력칸에 들어온 글자를 코드 형식으로 거른다. 소문자는 대문자로 바꾸고 공백·기호·한글은 버린다. */
export const sanitizeInviteCodeInput = (value: string) =>
  value
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .slice(0, INVITE_CODE_LENGTH);

const read = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
};

export const rememberInviteCode = (challengeId: string, code: string) => {
  memory.set(challengeId, code);
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), [challengeId]: code }));
  } catch {
    // 저장하지 못하면 메모리에만 둔다(앱을 다시 켜면 사라진다).
  }
};

export const getInviteCode = (challengeId: string): string | undefined => {
  if (typeof window === "undefined") return undefined;
  return memory.get(challengeId) ?? read()[challengeId];
};
