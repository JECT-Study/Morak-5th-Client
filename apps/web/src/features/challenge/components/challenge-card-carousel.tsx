"use client";

import useEmblaCarousel, { type UseEmblaCarouselType } from "embla-carousel-react";
import { useEffect, useState } from "react";

import type { MyChallengeCardData } from "../types";
import ChallengeCard from "./challenge-card/challenge-card";

type ChallengeCardCarouselProps = {
  challenges: MyChallengeCardData[];
};

/**
 * 팀원 칸처럼 카드 안에서 가로로 스크롤하는 영역을 손가락으로 밀면 캐러셀이 끌지 않는다.
 * 캐러셀이 터치를 가져가면 브라우저의 가로 스크롤이 막힌다. 넘치지 않는 영역과 마우스 드래그는 그대로 카드를 넘긴다.
 */
function shouldDragCard(
  _: NonNullable<UseEmblaCarouselType[1]>,
  event: MouseEvent | TouchEvent,
): boolean {
  if (!("touches" in event) || !(event.target instanceof Element)) return true;
  const scroller = event.target.closest("[data-horizontal-scroll]");
  return !scroller || scroller.scrollWidth <= scroller.clientWidth;
}

/**
 * 내 챌린지 카드를 가로로 넘기는 목록과 페이지 점.
 * Embla로 터치·마우스 드래그를 모두 받는다(브라우저 기본 가로 스크롤은 PC 마우스로 끌 수 없다).
 * 화면 좌우 여백(16px)을 남기고 다음 카드가 살짝 보이게 한다. 점을 누르면 그 카드로 이동한다.
 * 페이지 점은 Figma `5511:38051`(8px, 간격 6, 현재 brand · 나머지 tertiary). 카드 배경은 순서대로 주황·노랑을 번갈아 쓴다.
 */
export default function ChallengeCardCarousel({ challenges }: ChallengeCardCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    containScroll: "trimSnaps",
    watchDrag: shouldDragCard,
  });
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setActiveIndex(emblaApi.selectedScrollSnap());
    // 다른 탭에 갔다 오면 화면이 Activity로 남아 activeIndex는 그대로인데, Embla는 새로 만들어져 첫 카드부터 시작한다.
    // 새 인스턴스가 붙을 때마다 순번을 실제 위치에 맞춘다.
    onSelect();
    emblaApi.on("select", onSelect).on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect).off("reInit", onSelect);
    };
  }, [emblaApi]);

  return (
    <section aria-label="내 챌린지" aria-roledescription="carousel" className="flex flex-col gap-6">
      <div ref={emblaRef} className="overflow-hidden px-4">
        <ul className="flex gap-4">
          {challenges.map((challenge, index) => (
            <li
              key={`${challenge.phase}-${challenge.id}`}
              aria-roledescription="slide"
              aria-label={`${index + 1} / ${challenges.length}`}
              className="min-w-0 shrink-0 grow-0 basis-full"
            >
              <ChallengeCard
                challenge={challenge}
                tone={index % 2 === 0 ? "orange" : "yellow"}
                nearby={Math.abs(index - activeIndex) <= 1}
                className="h-full"
              />
            </li>
          ))}
        </ul>
      </div>

      {challenges.length > 1 && (
        <div className="flex justify-center gap-1.5">
          {challenges.map((challenge, index) => (
            <button
              key={`${challenge.phase}-${challenge.id}`}
              type="button"
              aria-label={`${index + 1}번째 챌린지로 이동`}
              aria-current={index === activeIndex}
              onClick={() => emblaApi?.scrollTo(index)}
              className={`size-2 rounded-full transition-colors ${
                index === activeIndex ? "bg-surface-brand" : "bg-surface-tertiary"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
