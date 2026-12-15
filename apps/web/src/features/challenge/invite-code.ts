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

/** 앞뒤가 영문·숫자가 아닌 곳으로 끊긴 6자리 영문·숫자 덩어리(문장 속 코드). */
const CODE_TOKEN = /(?:^|[^0-9A-Za-z])([0-9A-Za-z]{6})(?![0-9A-Za-z])/;

/**
 * 입력칸 값(타이핑·붙여넣기)을 코드로 읽는다. 소문자는 대문자로 바꾸고 공백·기호·한글은 버린다.
 * 기호·공백을 먼저 걸러 낸 뒤 자르므로 "AB-12-CD"는 "AB12CD"가 된다.
 * 거른 결과가 6자리를 넘으면(예: "Morak 초대 AB12CD") 문장 속 6자리 덩어리가 있을 때 그것을 쓴다.
 */
export const readInviteCodeInput = (value: string) => {
  const letters = value.toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (letters.length <= INVITE_CODE_LENGTH) return letters;
  const token = CODE_TOKEN.exec(value)?.[1];
  return token ? token.toUpperCase() : letters.slice(0, INVITE_CODE_LENGTH);
};

/**
 * 모달 푸터 상태. 시안 활성화(7057:28119)처럼 조회 중에도 버튼은 검정으로 두고 안내 문구를 함께 보인다.
 * 조회 중 중복 제출은 버튼을 회색으로 바꾸지 않고 aria-disabled와 제출 처리에서 막는다.
 */
export const inviteCodeFooterState = ({
  complete,
  busy,
  errorMessage,
}: {
  complete: boolean;
  busy: boolean;
  errorMessage: string | null;
}) => ({
  message: errorMessage ?? (busy ? "코드를 확인하고 있어요!" : null),
  tone: errorMessage ? ("error" as const) : ("info" as const),
  /** 6자리가 차기 전에만 회색(disabled) */
  disabled: !complete,
  /** 조회 중에는 모양은 그대로, 누를 수만 없게 */
  ariaDisabled: busy,
});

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
