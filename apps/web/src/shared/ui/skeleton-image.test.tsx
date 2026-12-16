import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  cachedImageUrl,
  forgetImage,
  imageCacheKey,
  rememberImage,
} from "@/shared/lib/image-cache";

import { Avatar } from "./avatar";
import { SkeletonImage } from "./skeleton-image";

const signed = (token: string) =>
  `https://x.supabase.co/storage/v1/object/sign/cert/a/1.jpg?token=${token}`;

describe("이미지 캐시", () => {
  it("서명 토큰이 달라도 같은 파일이면 앞서 불러온 주소를 쓴다", () => {
    expect(imageCacheKey(signed("a"))).toBe(imageCacheKey(signed("b")));
    expect(cachedImageUrl(signed("b"))).toBe(signed("b"));
    rememberImage(signed("a"));
    expect(cachedImageUrl(signed("b"))).toBe(signed("a"));
  });

  it("실패한 주소는 잊고 새 주소를 쓴다", () => {
    rememberImage(signed("c"));
    forgetImage(signed("c"));
    expect(cachedImageUrl(signed("d"))).toBe(signed("d"));
  });
});

describe("스켈레톤 이미지", () => {
  it("불러오는 동안 스켈레톤을 보이고 이미지는 투명하게 둔다", () => {
    const html = renderToStaticMarkup(
      <SkeletonImage src="https://x.supabase.co/new.jpg" alt="인증 사진" />,
    );
    expect(html).toContain('data-slot="skeleton"');
    expect(html).toContain("animate-pulse");
    expect(html).toMatch(/<img[^>]*opacity-0/);
  });

  it("같은 파일을 앞서 불러왔으면 토큰이 바뀌어도 그 주소를 먼저 쓴다", () => {
    rememberImage("https://x.supabase.co/seen.jpg?token=1");
    const html = renderToStaticMarkup(
      <SkeletonImage src="https://x.supabase.co/seen.jpg?token=2" />,
    );
    expect(html).toContain("seen.jpg?token=1");
    expect(html).not.toContain("seen.jpg?token=2");
  });

  it("주소가 없으면 이미지 없이 대체 표시만 그린다", () => {
    expect(renderToStaticMarkup(<SkeletonImage src={null} />)).not.toContain("<img");
    expect(renderToStaticMarkup(<Avatar variant="chat" imageUrl={null} />)).toContain(
      "default-avatar.svg",
    );
  });
});
