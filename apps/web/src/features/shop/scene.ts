import type { ShopSlot } from "./types";

/** 캠프 그림 390×458 안의 자리(스토리보드 12쪽). 그림은 시안용이라 새 그림이 오면 다시 맞춘다. */
export const SCENE = { width: 390, height: 458 };
export const MASCOT_BOX = { left: 108, top: 160, width: 194, height: 194 };

type Box = typeof MASCOT_BOX;

/** 뒤에서 앞으로 겹치는 순서 */
export const CAMP_SLOTS: Exclude<ShopSlot, "OUTFIT">[] = [
  "GARLAND",
  "HOUSE",
  "LANTERN",
  "HAMMOCK",
  "CHAIR",
  "TELESCOPE",
  "GUITAR",
];

const SLOT_BOXES: Record<string, Box> = {
  TRIANGLE_TENT: { left: 3, top: 132, width: 162, height: 171 },
  CAMPER_VAN: { left: -12, top: 143, width: 176, height: 166 },
  STRING_LIGHTS: { left: 0, top: 66, width: 390, height: 86 },
  LANTERN: { left: 320, top: 142, width: 79, height: 141 },
  HAMMOCK: { left: 263, top: 219, width: 118, height: 94 },
  CAMPING_CHAIR: { left: 14, top: 299, width: 84, height: 89 },
  TELESCOPE: { left: 301, top: 277, width: 86, height: 108 },
  ACOUSTIC_GUITAR: { left: 80, top: 266, width: 66, height: 111 },
};

export const boxOf = (code: string): Box | undefined => SLOT_BOXES[code];

export const boxStyle = ({ left, top, width, height }: Box) => ({
  left: `${(left / SCENE.width) * 100}%`,
  top: `${(top / SCENE.height) * 100}%`,
  width: `${(width / SCENE.width) * 100}%`,
  height: `${(height / SCENE.height) * 100}%`,
});

export const itemImage = (code: string) => `/images/shop/items/${code}.webp`;
export const stageImage = (stage: number | null) => `/images/shop/stages/${stage ?? 4}.webp`;
