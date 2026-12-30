import { readFileSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import ShopPage from "../page";

vi.mock("@/shared/layout/app-header", () => ({ default: () => null }));

const publicFile = (path: string) => new URL(`../../../../../public${path}`, import.meta.url);

describe("상점 준비중 화면", () => {
  const html = renderToStaticMarkup(<ShopPage />);

  it("안내 문구 위에 꾸밈용 모락이를 보인다", () => {
    const img = html.match(/<img[^>]*>/)?.[0];
    expect(img).toContain('src="/images/morak-campfire.svg"');
    expect(img).toContain('alt=""');
    expect(html.indexOf("<img")).toBeLessThan(html.indexOf("상점 준비중입니다!"));
  });

  it("동작 줄이기를 켜면 멈춘 그림을 고른다", () => {
    const source = html.match(/<source[^>]*>/)?.[0];
    expect(source).toContain('media="(prefers-reduced-motion: reduce)"');
    expect(source).toContain("/images/morak-campfire-still.svg");
  });

  it("다른 화면에서 그림을 미리 받지 않게 한다", () => {
    expect(html).toContain('loading="lazy"');
    expect(html).not.toContain('rel="preload"');
  });

  it("움직이는 파일에는 움직임이 있고 멈춘 파일에는 없다", () => {
    expect(readFileSync(publicFile("/images/morak-campfire.svg"), "utf8")).toContain("<animate");
    expect(readFileSync(publicFile("/images/morak-campfire-still.svg"), "utf8")).not.toContain(
      "<animate",
    );
  });
});
