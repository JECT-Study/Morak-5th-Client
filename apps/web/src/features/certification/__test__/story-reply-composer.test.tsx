import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { StoryReplyForm } from "../components/story-reply-composer";

type Props = ComponentProps<typeof StoryReplyForm>;

it("쓰던 답글은 그 글을 쓴 인증에서만 보인다", () => {
  const render = (certificationId: number) =>
    renderToStaticMarkup(
      <StoryReplyForm
        certificationId={certificationId}
        allowSending
        room={{ status: "connected" } as Props["room"]}
        reply={{ drafts: { 11: "멋져요" }, sentId: null } as unknown as Props["reply"]}
      />,
    );
  expect(render(11)).toContain('value="멋져요"');
  expect(render(12)).toContain('value=""');
});
