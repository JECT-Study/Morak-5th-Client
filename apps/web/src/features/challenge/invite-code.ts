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

/**
 * 타이핑한 입력칸 값을 코드로 읽는다. 소문자는 대문자로 바꾸고 공백·기호·한글은 버린 뒤 6자리로 자른다.
 * 거른 뒤에 자르므로 "AB-12-CD"는 "AB12CD"가 되고, 다 찬 뒤 한 글자 더 쳐도 앞 6자리를 유지한다.
 */
export const readInviteCodeInput = (value: string) =>
  value
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .slice(0, INVITE_CODE_LENGTH);

const CODE = "([0-9A-Za-z]{6})(?![0-9A-Za-z])";
/** 초대 링크 속 코드: 웹 주소 /invite/{코드}(OneLink af_web_dp처럼 인코딩된 것 포함)와 OneLink deep_link_sub1 */
const LINK_CODE = [
  new RegExp(`(?:/|%2F)invite(?:/|%2F)${CODE}`, "i"),
  new RegExp(`[?&]deep_link_sub1=${CODE}`, "i"),
];
/** "초대 코드: AB12CD", "코드 AB12CD"처럼 "코드" 바로 뒤의 6자리 */
const LABELED_CODE = new RegExp(String.raw`코드\s*[:：]?\s*` + CODE);
/**
 * 앞뒤가 영문·숫자가 아닌 곳으로 끊긴 6자리 덩어리. 앞쪽 경계는 lookbehind 대신 한 글자를 같이 잡고 그룹 1만 쓴다.
 * lookbehind는 iOS 16.4 미만 WebKit에서 정규식을 만들 때부터 SyntaxError라 이 모듈을 쓰는 화면이 깨진다(앱 최소 iOS 15.1).
 */
const CODE_TOKEN = new RegExp(`(?:^|[^0-9A-Za-z])${CODE}`, "g");

/**
 * 붙여넣은 글(공유 문구·링크·코드)에서 코드를 찾는다. 앞에 나온 아무 6글자 영단어("Coding", 링크의 "invite")를
 * 잡지 않도록 순서대로 찾는다: 1) 초대 링크 속 코드 2) "코드" 뒤의 6자리 3) 6자리 덩어리가 딱 하나일 때 그것.
 * 그래도 못 정하면 타이핑과 같이 영문·숫자만 걸러 6자리로 자른다.
 */
export const extractInviteCode = (text: string) => {
  const found =
    LINK_CODE.map((pattern) => pattern.exec(text)?.[1]).find(Boolean) ??
    LABELED_CODE.exec(text)?.[1];
  if (found) return found.toUpperCase();
  const tokens = new Set(Array.from(text.matchAll(CODE_TOKEN), (match) => match[1].toUpperCase()));
  if (tokens.size === 1) return [...tokens][0];
  return readInviteCodeInput(text);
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
