import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";

import { MedalSection } from "@/features/profile/components/profile-sections";

import MyMedalsScreen from "../components/my-medals";

const mocks = vi.hoisted(() => ({ query: {} as Record<string, unknown> }));
vi.mock("../use-records", () => ({ useMyMedals: () => mocks.query }));
vi.mock("../components/account-gate", () => ({
  AccountGate: ({ children }: { children: (userId: number) => ReactNode }) => children(7),
}));

const medal = (level: number, earned: boolean) => ({
  code: `COMPLETION_${level}`,
  category: "COMPLETION",
  level,
  name: `완주의 불꽃 ${level}`,
  iconUrl: null,
  earned,
});
const count = (html: string, text: string) => html.split(text).length - 1;

it("획득 메달 상세는 받은 수와 이름을 보이고 못 받은 메달은 이름을 가린다", () => {
  mocks.query = { data: { earnedCount: 1, medals: [medal(1, true), medal(2, false)] } };
  const html = renderToStaticMarkup(<MyMedalsScreen />);
  expect(html.replace(/<[^>]+>/g, "")).toContain("메달 획득 1");
  expect(html).toContain("완주의 불꽃 1");
  expect(html).not.toContain("완주의 불꽃 2");
  expect(count(html, "잠긴 메달")).toBe(1);
});

it("받은 메달이 없으면 잠긴 메달 대신 안내를 보인다", () => {
  mocks.query = { data: { earnedCount: 0, medals: [medal(1, false)] } };
  const html = renderToStaticMarkup(<MyMedalsScreen />);
  expect(html).toContain("작은 실천을 쌓아 첫 메달을 모아보세요.");
  expect(html).not.toContain("잠긴 메달");
});

it("마이페이지 메달 묶음은 메달이 있든 없든 상세로 가는 더 보기를 보인다", () => {
  const some = renderToStaticMarkup(<MedalSection medals={[medal(1, true)]} />);
  const none = renderToStaticMarkup(<MedalSection medals={[]} />);
  for (const html of [some, none]) {
    expect(html).toContain("획득 메달");
    expect(html).toContain('href="/my/medals"');
  }
  expect(count(some, "잠긴 메달")).toBe(3);
  expect(none).toContain("아직 획득한 메달이 없어요.");
});

it("마이페이지 메달 묶음은 받은 메달을 모두 넘겨 볼 수 있고 네 개부터는 잠긴 칸을 채우지 않는다", () => {
  const html = renderToStaticMarkup(
    <MedalSection medals={[1, 2, 3, 4, 5].map((level) => medal(level, true))} />,
  );
  expect(html).toContain("완주의 불꽃 5");
  expect(html).not.toContain("잠긴 메달");
});
