import CampScene from "./camp-scene";

/** 마이페이지·타인 프로필의 옷 입은 모락이. 캠핑장 물건은 없고 낮·밤 구분 없이 같은 배경이다. */
export default function ProfileMoraki({
  outfitImageUrl,
  stage,
}: {
  outfitImageUrl: string | null | undefined;
  stage: number | null;
}) {
  return (
    <div
      role="img"
      aria-label="모락이"
      className="rounded-16 mx-auto w-full max-w-[220px] overflow-hidden"
    >
      <CampScene
        equipped={outfitImageUrl ? { OUTFIT: "outfit" } : {}}
        imageOf={() => outfitImageUrl ?? undefined}
        stage={stage}
        day
      />
    </div>
  );
}
