import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import ArchivedChallenges from "../components/archived-challenges";
import { useArchivedChallenges } from "../use-archived-challenges";

vi.mock("../use-archived-challenges");

const render = (myStatus: string) => {
  const item = {
    participationId: 1,
    challengeId: 1,
    title: "매일 아침 6시 기상 인증",
    category: "LIFESTYLE",
    startDate: "2026-10-20",
    endDate: "2026-11-02",
    pointAmount: 3500,
    currentCount: 8,
    capacity: 10,
    coverImageUrl: null,
    myStatus,
  };
  vi.mocked(useArchivedChallenges).mockReturnValue({
    data: { pages: [{ items: [item] }] },
  } as unknown as ReturnType<typeof useArchivedChallenges>);
  return renderToStaticMarkup(<ArchivedChallenges />);
};

describe("챌린지 기록 결과 배지", () => {
  it("완주와 퇴출을 구분한다", () => {
    expect(render("COMPLETED")).toContain("완주");
    expect(render("COMPLETED")).not.toContain("퇴출");
    expect(render("EXPELLED")).toContain("퇴출");
    expect(render("EXPELLED")).not.toContain("완주");
  });

  it.each(["EARLY_ENDED", "DISCARDED", "SOMETHING_NEW"])(
    "%s에는 배지를 붙이지 않는다",
    (status) => {
      expect(render(status)).not.toMatch(/완주|퇴출/);
      expect(render(status).match(/data-slot="badge"/g)).toHaveLength(1);
    },
  );
});
