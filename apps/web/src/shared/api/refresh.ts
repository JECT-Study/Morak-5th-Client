/**
 * 액세스 토큰 재발급(브라우저 전용).
 * BFF /api/auth/refresh가 refresh_token 쿠키로 재발급하고 새 쿠키를 심어 준다.
 * 백엔드가 리프레시 토큰을 한 번 쓰면 폐기(rotation)하므로,
 * 같은 탭에서 동시에 여러 요청이 401을 받아도 재발급은 한 번만 보낸다.
 */
export const REFRESH_URL = "/api/auth/refresh";

/** 진행 중인 재발급. 없으면 null */
let refreshing: Promise<boolean> | null = null;

/**
 * 재발급이 401(리프레시 토큰 없음·만료·폐기)로 실패해 세션이 없다고 본 상태.
 * 비로그인 둘러보기에서 화면마다 401 → 재발급 401이 되풀이되지 않게, 이 상태면 재발급을 보내지 않는다.
 * 로그인은 모두 서버 리다이렉트(전체 새로고침)라 모듈이 새로 올라오며 풀린다.
 * 다른 탭에서 로그인했을 수 있으므로 화면이 다시 보이면 풀어 한 번은 다시 시도한다.
 */
let sessionGone = false;

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") sessionGone = false;
  });
}

/**
 * 재발급이 서버에서 401로 거절돼 세션이 없다고 본 상태인지.
 * 재발급이 네트워크 오류·시간 초과·서버 오류로 실패한 경우는 false다(request는 이때도 원래의 401을 던진다).
 */
export const isSessionGone = () => sessionGone;

/**
 * 재발급 요청이 이 시간 안에 끝나지 않으면 네트워크 오류로 본다.
 * 네트워크가 바뀌는 중에는 요청이 응답 없이 멈출 수 있고, 그동안 다른 요청의 재발급도 모두 이 요청을 기다린다.
 */
const REFRESH_TIMEOUT = 15_000;

/** 재발급을 시도하고 성공 여부를 돌려준다. 동시에 불리면 같은 결과를 기다린다. */
export function refreshOnce(): Promise<boolean> {
  if (sessionGone) return Promise.resolve(false);
  refreshing ??= requestRefresh().finally(() => {
    // 끝나면 비워서, 다음에 또 만료됐을 때 다시 재발급할 수 있게 한다.
    refreshing = null;
  });
  return refreshing;
}

async function requestRefresh(): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REFRESH_TIMEOUT);
  try {
    const response = await fetch(REFRESH_URL, {
      method: "POST",
      credentials: "same-origin",
      signal: controller.signal,
    });
    // TODO: 실패 코드(AUTH_007 / AUTH_003)를 구분할 필요가 있으면 본문을 읽어서 돌려준다.
    // 401은 다시 보내도 같다(쿠키가 없거나 정리됐다). 서버 오류·네트워크 오류는 다음에 다시 시도한다.
    if (response.status === 401) sessionGone = true;
    return response.ok;
  } catch {
    // 네트워크 오류·시간 초과도 실패로 본다. 세션이 없다고 보지는 않는다(sessionGone 그대로).
    return false;
  } finally {
    clearTimeout(timer);
  }
}
