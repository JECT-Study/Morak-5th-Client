/**
 * 로그인하지 않은 채 초대 링크로 들어온 사람의 초대 코드를 로그인이 끝날 때까지 들고 있는다.
 * 카카오 로그인은 서버 리다이렉트로 돌아와 "/"로 가므로(after-login-path.ts), 링크로 오려던 곳을 잃지 않게
 * 코드를 저장해 두었다가 로그인·온보딩이 끝나면 PendingInviteRedirect가 /invite/{코드}로 보낸다.
 * 오래 남은 코드가 뜬금없이 열리지 않도록 24시간만 유효하다.
 */
const KEY = "morak:pending-invite";
const TTL_MS = 24 * 60 * 60 * 1000;

export const savePendingInvite = (code: string) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ code, savedAt: Date.now() }));
  } catch {
    // 저장하지 못하면 로그인 뒤 홈으로 간다. 링크를 다시 누르면 된다.
  }
};

/** 저장된 코드를 꺼내고 지운다. 없거나 오래됐으면 null. */
export const takePendingInvite = (now = Date.now()): string | null => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    localStorage.removeItem(KEY);
    const saved = JSON.parse(raw) as { code?: unknown; savedAt?: unknown };
    if (typeof saved.code !== "string" || typeof saved.savedAt !== "number") return null;
    return now - saved.savedAt > TTL_MS ? null : saved.code;
  } catch {
    return null;
  }
};
