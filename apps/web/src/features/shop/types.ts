export type ShopSlot =
  "OUTFIT" | "HOUSE" | "GARLAND" | "LANTERN" | "CHAIR" | "HAMMOCK" | "GUITAR" | "TELESCOPE";

export type ShopItem = {
  code: string;
  name: string;
  slot: ShopSlot;
  price: number;
  owned: boolean;
  onSale: boolean;
  /** Supabase에 올린 그림 주소 */
  imageUrl: string;
};

/** 자리 → 상품 code. 빈 자리는 없다. */
export type Equipped = Partial<Record<ShopSlot, string>>;

/** GET /shop 응답 data */
export type Shop = {
  woodBalance: number;
  /** 모락이 단계(1~5). 인증 기록이 없으면 null */
  morakiStage: number | null;
  items: ShopItem[];
  equipped: Equipped;
};

export type PurchaseInput = { itemCode: string; price: number; requestId: string };

export type PurchaseResult = {
  woodBalance: number;
  ownedItemCodes: string[];
  equipped: Equipped;
};
