import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ChatRoomItem } from "../chat-api";
import ChatList from "../components/chat-list";
import { formatUnreadCount } from "../format";

let rooms: ChatRoomItem[] = [];
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("../use-chat-list", () => ({
  useChatIdentity: () => ({ data: { userId: 1 }, isFetching: false, isError: false, error: null }),
  useChatList: () => ({
    data: { ongoingCount: 1, endedCount: 0, rooms },
    isPending: false,
    error: null,
  }),
}));

const room = (overrides: Partial<ChatRoomItem> = {}): ChatRoomItem => ({
  challengeId: 1,
  title: "영어 면접준비",
  coverImageUrl: null,
  visibility: "PRIVATE",
  durationDays: 14,
  startDate: "2026-12-20",
  endDate: "2027-01-02",
  memberCount: 30,
  status: "ONGOING",
  writable: true,
  unreadCount: 0,
  lastMessage: { id: 1, type: "USER", content: "안녕하세요", createdAt: "2026-12-20T01:00:00Z" },
  ...overrides,
});
const render = () => renderToStaticMarkup(<ChatList />);
const text = () => render().replace(/<[^>]+>/g, "|");

describe("채팅 목록", () => {
  beforeEach(() => {
    rooms = [room()];
  });

  it("제목·인원, 마지막 메시지, 기간·공개 여부 순서로 보인다", () => {
    expect(text()).toMatch(/영어 면접준비\|+30\|+명\|+안녕하세요\|+14일 챌린지 · 비공개/);
  });

  it("공개 방과 메시지가 없는 방도 기간·공개 여부를 보인다", () => {
    rooms = [room({ visibility: "PUBLIC", durationDays: 7, lastMessage: null })];
    expect(text()).toMatch(/영어 면접준비\|+30\|+명\|+7일 챌린지 · 공개/);
  });

  it("종료된 방을 흐리게 하지 않는다", () => {
    rooms = [room({ status: "ENDED" })];
    expect(render()).toContain("영어 면접준비");
    expect(render()).not.toContain("opacity-60");
  });

  it("안 읽은 메시지가 있을 때만 배지를 시각 뒤에 보인다", () => {
    expect(render()).not.toContain("읽지 않은 메시지");
    rooms = [room({ unreadCount: 1000 })];
    expect(render()).toContain('aria-label="읽지 않은 메시지 1000개"');
    expect(text()).toMatch(/12\. 20\.\|+\+999/);
  });

  it("안 읽은 수는 1000개부터 +999로 줄인다", () => {
    expect(formatUnreadCount(1)).toBe("1");
    expect(formatUnreadCount(999)).toBe("999");
    expect(formatUnreadCount(1000)).toBe("+999");
  });
});
