/* eslint-disable @next/next/no-img-element -- 겹쳐 놓는 작은 정적 그림이라 next/image 최적화가 필요 없다. */
import { cn } from "@/shared/lib/utils";

import { boxOf, boxStyle, CAMP_SLOTS, MASCOT_BOX, SCENE, stageImage } from "../scene";
import type { Equipped } from "../types";

const LIGHTS = ["STRING_LIGHTS", "LANTERN"];

/**
 * 모락이와 캠핑장. equipped에 옷만 넘기면 옷 입은 모락이만 보인다(마이페이지·타인 프로필).
 * 낮과 밤 배경은 1.5초 동안 서서히 바뀌고, 낮에는 알전구와 랜턴이 꺼진다.
 * TODO: 옷의 단계별 얼굴 그림이 나오면 얼굴을 바꾼다. 지금 옷 그림은 4단계 얼굴이다.
 */
export default function CampScene({
  equipped,
  imageOf,
  stage,
  day,
  celebrate = 0,
  className,
}: {
  equipped: Equipped;
  /** 상품 code → 그림 주소 */
  imageOf: (code: string) => string | undefined;
  stage: number | null;
  day: boolean;
  /** 데려올 때마다 늘려 모락이를 한 번 뛰게 한다 */
  celebrate?: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn("relative w-full overflow-hidden", className)}
      style={{ aspectRatio: `${SCENE.width} / ${SCENE.height}` }}
    >
      {(["night", "day"] as const).map((time) => (
        <img
          key={time}
          src={`/images/shop/bg-${time}.svg`}
          alt=""
          className={cn(
            "absolute inset-0 size-full transition-opacity duration-[1500ms]",
            time === "day" && !day && "opacity-0",
          )}
        />
      ))}
      {CAMP_SLOTS.map((slot) => {
        const code = equipped[slot];
        const box = code && boxOf(code);
        if (!code || !box) return null;
        return (
          <img
            key={slot}
            src={imageOf(code)}
            alt=""
            className={cn(
              "absolute object-contain object-bottom transition-[filter] duration-[1500ms]",
              LIGHTS.includes(code) && day && "brightness-95 saturate-50",
            )}
            style={boxStyle(box)}
          />
        );
      })}
      <div
        key={celebrate}
        className={cn("absolute", celebrate > 0 && "motion-safe:animate-shop-hop")}
        style={boxStyle(MASCOT_BOX)}
      >
        {equipped.OUTFIT ? (
          <img
            src={imageOf(equipped.OUTFIT)}
            alt=""
            className="size-full object-contain object-bottom"
          />
        ) : (
          <>
            <img
              src={stageImage(stage)}
              alt=""
              className="size-full object-contain object-bottom pb-[8%]"
            />
            <img src="/images/shop/log.svg" alt="" className="absolute bottom-0 left-[10%] w-4/5" />
          </>
        )}
        {celebrate > 0 && (
          <span className="text-title-1 motion-safe:animate-shop-spark absolute inset-x-0 top-0 hidden text-center motion-safe:block">
            ✨ 🔥 ✨
          </span>
        )}
      </div>
    </div>
  );
}
