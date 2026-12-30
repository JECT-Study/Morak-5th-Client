const TIME_ZONE = "Asia/Seoul";

/** 채팅 참여자 역할 배지. 일반 참여자는 배지가 없다. */
export const roleLabel = (role: string | undefined) => {
  if (role === "HOST") return "방장";
  if (role === "DEPUTY" || (role && /SUB|VICE/.test(role))) return "부방장";
  return null;
};

/** 메시지 시간. 예) "오전 9:10" */
export const formatChatTime = (createdAt: string) =>
  new Date(createdAt).toLocaleTimeString("ko-KR", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  });

/** 날짜 구분선. 예) "2026년 11월 17일" */
export const formatChatDate = (createdAt: string) =>
  new Date(createdAt).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: TIME_ZONE,
  });

/** 같은 날(한국 시간)인지 비교할 때 쓰는 "YYYY-MM-DD" */
export const chatDateKey = (createdAt: string) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE }).format(new Date(createdAt));

/** 안 읽은 메시지 수. 1000개부터는 "+999"로 줄인다. */
export const formatUnreadCount = (count: number) => (count > 999 ? "+999" : String(count));
