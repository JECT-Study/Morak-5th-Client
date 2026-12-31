import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import { RecordSection } from "../components/profile-sections";

// 닫힌 시트는 그려지지 않으므로 내용만 그대로 그린다.
vi.mock("@/shared/ui/bottom-sheet", () => ({
  default: ({ children }: { children: ReactNode }) => <div data-sheet>{children}</div>,
}));

const record = {
  certificationRate: 86,
  morakiStage: 4,
  hasCertificationRecord: true,
  completedCount: 1,
  midwayFailCount: 3,
};
const render = (patch = {}) =>
  renderToStaticMarkup(<RecordSection profile={{ ...record, ...patch }} />);
/** 막대 위 가운데 그림(묶음의 첫 그림) */
const hero = (html: string) => html.match(/<img[^>]* src="([^"]+)"/)?.[1];
const values = (html: string) => [...html.matchAll(/>([\d-]+[%회])</g)].map((match) => match[1]);

it("인증률만큼 막대를 채우고 수치 세 개와 설명 버튼을 보인다", () => {
  const html = render();
  expect(values(html)).toEqual(["86%", "1회", "3회"]);
  expect(html).toContain("width:86%");
  for (const label of ["개인 인증률", "누적 완주", "중도 실패"])
    expect(html).toContain(`aria-label="${label} 설명"`);
});

it("인증 기록이 없으면 빈 막대와 -를 보이고 내 모락이를 표시하지 않는다", () => {
  const html = render({
    certificationRate: null,
    morakiStage: null,
    hasCertificationRecord: false,
    completedCount: 0,
    midwayFailCount: 0,
  });
  expect(values(html)).toEqual(["-%", "-회", "-회"]);
  expect(html).not.toContain("width:");
  expect(html).not.toContain("내 모락이");
  expect(hero(html)).toBe("/images/chat-profile-flame.svg");
});

it("0%도 기록이 있으면 0%로 보인다", () => {
  expect(values(render({ certificationRate: 0, morakiStage: 1 }))[0]).toBe("0%");
});

it("내 모락이는 표시 인증률이 아니라 서버가 준 단계에 붙는다", () => {
  // 29.6%는 서버가 30%로 반올림해 주지만 단계는 1이다.
  const html = render({ certificationRate: 30, morakiStage: 1 });
  const stages = html
    .split("<li")
    .slice(1)
    .filter((item) => item.includes("morak-stage-"));
  expect(stages).toHaveLength(5);
  expect(stages.map((item) => item.includes("내 모락이"))).toEqual([
    true,
    false,
    false,
    false,
    false,
  ]);
});

it.each([1, 2, 3, 4, 5])("%i단계면 가운데 그림이 시트의 내 모락이와 같다", (stage) => {
  // 표시 인증률(30%)과 어긋난 단계여도 서버가 준 단계를 따른다.
  const html = render({ certificationRate: 30, morakiStage: stage });
  const mine = html.split("<li").find((item) => item.includes("내 모락이"));
  expect(hero(html)).toBe(`/images/morak-stage-${stage}.svg`);
  expect(hero(mine ?? "")).toBe(hero(html));
});
