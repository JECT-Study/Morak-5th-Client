import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ChatReadOnlyNotice } from "../components/chat-input";
import { IncomingMessage, OutgoingMessage, SystemMessage } from "../components/chat-message";
import type { ChatMessage } from "../type";

const message = (overrides: Partial<ChatMessage> = {}): ChatMessage => ({
  id: 1,
  type: "USER",
  clientMessageId: null,
  sender: { userId: 2, nickname: "모락친구", profileImageUrl: null, role: "HOST" },
  content: "안녕하세요",
  reply: null,
  createdAt: "2026-12-31T00:12:00Z",
  ...overrides,
});
const reply = { certificationId: 7, authorNickname: "모락친구", certDate: "2026-01-01" };

describe("채팅 메시지", () => {
  it("보낸 말풍선은 오른쪽 위, 받은 말풍선은 왼쪽 위만 각지고 답장은 모두 둥글다", () => {
    const outgoing = renderToStaticMarkup(<OutgoingMessage message={message()} />);
    const incoming = renderToStaticMarkup(
      <IncomingMessage message={message()} continued={false} />,
    );
    const answered = renderToStaticMarkup(<OutgoingMessage message={message({ reply })} />);
    expect(outgoing).toContain("rounded-tr-none");
    expect(outgoing).not.toContain("rounded-tl-none");
    expect(incoming).toContain("rounded-tl-none");
    expect(incoming).not.toContain("rounded-tr-none");
    expect(answered).not.toMatch(/rounded-t[lr]-none/);
  });

  it("원본을 열 수 있는 답장에만 '원본 열기'를 보인다", () => {
    const render = (certDate: string | null) =>
      renderToStaticMarkup(
        <OutgoingMessage
          message={message({ reply: { ...reply, certDate } })}
          onOpenReply={() => {}}
        />,
      );
    expect(render("2026-01-01")).toContain("2026.01.01");
    expect(render("2026-01-01")).toContain("원본 열기");
    expect(render(null)).not.toContain("원본 열기");
    expect(render(null)).toContain("disabled");
  });

  it("판정 경고에만 제목을 붙인다", () => {
    const render = (content: string) =>
      renderToStaticMarkup(<SystemMessage message={message({ type: "SYSTEM", content })} />);
    expect(render("업무 경고가 2회 누적되었어요.")).toContain("판정 업무 경고 안내");
    expect(render("챌린지가 시작됐어요.")).not.toContain("판정 업무 경고 안내");
  });

  it("퇴장한 방의 안내는 시안 문구를 쓴다", () => {
    expect(renderToStaticMarkup(<ChatReadOnlyNotice reason="left" />)).toContain(
      "퇴장 전 까지의 기록만 확인 할 수 있어요.",
    );
  });
});
