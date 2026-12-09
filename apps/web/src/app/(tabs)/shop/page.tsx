import AppHeader from "@/shared/layout/app-header";

// 상점 기능(포인트로 무엇을 사는지)이 정해지기 전까지 준비 중 안내만 둔다(Figma Recruiting_home 2587:23612).
export default function ShopPage() {
  return (
    <>
      <AppHeader title="상점" />
      <main className="flex flex-1 flex-col items-center justify-center gap-[5px] px-4 text-center">
        <p className="text-title-1 font-title text-fg-neutral">상점 준비중입니다!</p>
        <p className="text-body-lg font-body-normal text-fg-secondary">Coming Soon</p>
      </main>
    </>
  );
}
