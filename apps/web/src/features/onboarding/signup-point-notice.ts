const PREFIX = "morak:signup-point-notice:";
const CHANGE_EVENT = "morak:signup-point-notice-change";

/** 온보딩 성공 응답의 사용자에게만 안내를 예약한다. 저장 불가 시 안내하지 않는다. */
export function reserveSignupPointNotice(userId: number) {
  try {
    localStorage.setItem(`${PREFIX}${userId}`, "pending");
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // 저장소를 사용할 수 없는 환경에서는 확인 여부를 보장할 수 없다.
  }
}

export function hasSignupPointNotice(userId: number | undefined) {
  if (userId === undefined) return false;
  try {
    return localStorage.getItem(`${PREFIX}${userId}`) === "pending";
  } catch {
    return false;
  }
}

export function dismissSignupPointNotice(userId: number) {
  try {
    localStorage.removeItem(`${PREFIX}${userId}`);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // 저장소 접근 실패 시 다음 방문에서 다시 확인한다.
  }
}

export function subscribeSignupPointNotice(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}
