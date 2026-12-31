import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Calendar } from "./calendar";

const render = () =>
  renderToStaticMarkup(
    <Calendar
      mode="single"
      month={new Date(2025, 2, 1)}
      startMonth={new Date(2025, 2, 1)}
      today={new Date(2025, 2, 4)}
    />,
  );

describe("달력", () => {
  it("이번 달 날짜만 버튼으로 그린다", () => {
    const days = [...render().matchAll(/<td[^>]*data-day="([^"]+)"[^>]*>(<button)?/g)]
      .filter(([, , button]) => button)
      .map(([, day]) => day);
    expect(days).toHaveLength(31);
    expect(days.every((day) => day?.startsWith("2025-03"))).toBe(true);
  });

  it("더 갈 수 없는 달의 화살표는 비활성으로 알린다", () => {
    const html = render();
    expect(html).toMatch(/<button[^>]*aria-disabled="true"[^>]*aria-label="이전 달로 이동"/);
    expect(html).not.toMatch(/<button[^>]*aria-disabled="true"[^>]*aria-label="다음 달로 이동"/);
  });
});
