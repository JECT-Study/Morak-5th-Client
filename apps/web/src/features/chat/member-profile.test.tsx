import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api/client";
import { Medals, QueryError, Record } from "./components/member-profile";

vi.mock("@/features/records/use-records", () => ({
  useMemberRecord: vi.fn(),
  useUserMedals: () => ({
    data: {
      medals: [
        {
          code: "CERTIFICATION_2",
          category: "CERTIFICATION",
          level: 2,
          name: "꾸준함",
          iconUrl: null,
        },
      ],
    },
  }),
  useMedalCatalog: () => ({
    data: {
      categories: [
        {
          category: "CERTIFICATION",
          name: "꾸준함",
          medals: [1, 2, 3].map((level) => ({
            code: `CERTIFICATION_${level}`,
            level,
            iconUrl: null,
          })),
        },
      ],
    },
  }),
}));

describe("팀원 프로필 화면", () => {
  it("기록 오류를 상태에 맞게 보여 주고 404에서는 재시도를 숨긴다", () => {
    const render = (status: number, code: string) =>
      renderToStaticMarkup(
        <QueryError error={new ApiError(status, code, "오류")} retry={() => {}} record />,
      );
    expect(render(403, "FORBIDDEN")).toContain("참여 확정된 팀원만");
    expect(render(404, "NOT_FOUND")).not.toContain("다시 시도");
    expect(render(403, "ACCOUNT_CHANGED")).toContain("화면 새로고침");
  });

  it("기록이 없으면 숫자를 숨기고 통계의 이름이 값보다 먼저 나온다", () => {
    const html = renderToStaticMarkup(
      <Record
        record={{
          userId: 9,
          nickname: "팀원",
          profileImageUrl: null,
          role: "MEMBER",
          certificationRate: null,
          approvedCount: 0,
          totalCount: 0,
          currentStreak: 0,
          weeklyCount: 0,
          recent: [],
        }}
      />,
    );
    expect(html).not.toContain("기록 없음");
    expect(html).not.toContain("0%</span>");
    expect(html.indexOf("<dt")).toBeLessThan(html.indexOf("<dd"));
  });

  it("최고 레벨 이하 두 개를 획득, 나머지를 잠금으로 표시한다", () => {
    const html = renderToStaticMarkup(<Medals viewerId={7} targetId={9} />);
    expect(html).toContain("메달 획득");
    expect(html).toContain(">2</span>");
    expect(html.match(/>획득<\/span>/g)).toHaveLength(2);
    expect(html.match(/>잠금<\/span>/g)).toHaveLength(1);
    expect(html).not.toContain("확인 불가");
  });
});
