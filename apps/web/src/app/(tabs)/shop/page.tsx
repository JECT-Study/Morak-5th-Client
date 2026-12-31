import AppHeader from "@/shared/layout/app-header";

// 상점 기능(포인트로 무엇을 사는지)이 정해지기 전까지 준비 중 안내만 둔다(Figma Recruiting_home 2587:23612).
// 장작불 모락이는 시안에 없고 오너 결정으로 넣었다. SVG 안에 움직임이 있어 최적화 도구로 다시 저장하지 않는다.
export default function ShopPage() {
  return (
    <>
      {/* 상점만 제목이 왼쪽 12에서 시작한다(다른 탭은 16). */}
      <div className="contents bg-inherit [&>header>div]:pl-3">
        <AppHeader title="상점" />
      </div>
      <main className="flex flex-1 flex-col items-center justify-center gap-[5px] px-4 text-center">
        <picture>
          <source
            media="(prefers-reduced-motion: reduce)"
            srcSet="/images/morak-campfire-still.svg"
          />
          {/* 다른 탭에서 상점을 미리 불러올 때 그림까지 받지 않게 lazy로 둔다. */}
          <img
            src="/images/morak-campfire.svg"
            alt=""
            width={200}
            height={200}
            loading="lazy"
            className="size-[200px]"
          />
        </picture>
        <p className="text-title-1 font-title text-fg-neutral">상점 준비중입니다!</p>
        <p className="text-body-lg font-body-normal text-fg-secondary">Coming Soon</p>
      </main>
    </>
  );
}
