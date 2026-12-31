import { describe, expect, it } from "vitest";

import { judgeDeadlineText } from "../judge-deadline";

const now = new Date("2026-12-31T10:00:00+09:00");
const due = (day: string) => ({ judgeDueAt: `${day}T03:00:00Z` });

describe("판정 마감 안내", () => {
  it("마감일에 맞춰 오늘·내일로 보인다", () => {
    expect(judgeDeadlineText([due("2026-12-31")], now)).toBe("오늘 낮 12시까지 판정해 주세요");
    expect(judgeDeadlineText([due("2027-01-01")], now)).toBe("내일 낮 12시까지 판정해 주세요");
  });

  it("마감이 섞이면 가장 이른 마감의 건수만 알린다", () => {
    const items = [due("2027-01-01"), due("2026-12-31"), due("2026-12-31")];
    expect(judgeDeadlineText(items, now)).toBe("오늘 낮 12시까지 2건을 판정해 주세요");
  });

  it("이미 지난 마감은 알리지 않는다", () => {
    const afternoon = new Date("2026-12-31T12:00:00+09:00");
    expect(judgeDeadlineText([due("2026-12-31")], afternoon)).toBeNull();
    expect(judgeDeadlineText([], now)).toBeNull();
  });
});
