import { describe, expect, it } from "vitest";

import { parseRecruitingQuery, toRecruitingQuery } from "../recruiting-query";

const parse = (query: string) => parseRecruitingQuery(new URLSearchParams(query));

describe("모집 중 검색 조건 URL 쿼리", () => {
  it("조건이 없으면 빈 필터와 기본 정렬", () => {
    expect(parse("")).toEqual({ filter: {}, sort: "deadline" });
    expect(toRecruitingQuery({}, "deadline")).toBe("");
  });

  it("적용한 조건을 쿼리로 바꾸고 다시 읽으면 같다", () => {
    const filter = { category: "STUDY", keyword: "기상", duration: 14, maxPoint: 0 } as const;
    const query = toRecruitingQuery(filter, "latest");
    expect(parse(query)).toEqual({ filter, sort: "latest" });
  });

  it("0P는 포인트 조건으로 남긴다", () => {
    expect(parse("maxPoint=0").filter).toEqual({ maxPoint: 0 });
    expect(parse("maxPoint=").filter).toEqual({});
  });

  it("최대값 5,000P는 포인트 조건을 없앤다", () => {
    expect(toRecruitingQuery({ maxPoint: 5000 }, "deadline")).toBe("");
    expect(toRecruitingQuery({ category: "STUDY", maxPoint: 5000 }, "deadline")).toBe(
      "category=STUDY",
    );
    expect(parse("maxPoint=5000").filter).toEqual({});
    expect(parse("maxPoint=4000").filter).toEqual({ maxPoint: 4000 });
  });

  it("모르는 값은 버린다", () => {
    expect(parse("category=FOO&duration=10&maxPoint=-1&sort=random&q=%20%20")).toEqual({
      filter: {},
      sort: "deadline",
    });
  });
});
