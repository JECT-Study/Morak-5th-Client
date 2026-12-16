import type { ChatMessage } from "./type";

export const MISSED_PAGE_SIZE = 100;

/**
 * 재연결할 때 끊긴 동안 놓친 메시지를 채우는 함수를 만든다.
 * 돌려준 함수는 받은 적 있는 마지막 id(getLastId) 이후를 끝까지 불러와 add로 넘기고 true를 돌려준다.
 * 아직 받은 메시지가 없으면(첫 연결) 아무것도 하지 않고 false를 돌려준다.
 *
 * 채우다 실패하면 어디까지 채웠는지 기억했다가 다음 호출에서 거기부터 다시 채운다.
 * 그 사이 구독으로 받은 새 메시지 때문에 마지막 id가 앞서가도 빈 구간을 건너뛰지 않는다.
 */
export function createMissedMessageSync(
  fetchAfter: (after: number, limit: number) => Promise<ChatMessage[]>,
  add: (messages: ChatMessage[]) => void,
  getLastId: () => number | null,
) {
  /** 채우지 못한 구간의 시작(이 id 이후). 다 채웠으면 null */
  let gapFrom: number | null = null;

  return async () => {
    let cursor = gapFrom ?? getLastId();
    if (cursor === null) return false;
    gapFrom = cursor;
    for (;;) {
      const missed = await fetchAfter(cursor, MISSED_PAGE_SIZE);
      add(missed);
      if (missed.length < MISSED_PAGE_SIZE) break;
      cursor = missed[missed.length - 1].id;
      gapFrom = cursor;
    }
    gapFrom = null;
    return true;
  };
}
