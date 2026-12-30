"use client";
/* eslint-disable @next/next/no-img-element -- 정적 상품 그림 */

import { useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { AFTER_LOGIN_COOKIE } from "@/features/auth/after-login-cookie";
import { useChatIdentity } from "@/features/chat/use-chat-list";
import { recordKeys } from "@/features/records/use-records";
import { ApiError } from "@/shared/api/client";
import { cn } from "@/shared/lib/utils";
import { createUuid } from "@/shared/lib/uuid";
import BottomSheet from "@/shared/ui/bottom-sheet";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import { withObject, withSubject } from "../josa";
import { confirmPurchase, describeFailure } from "../purchase";
import { changeEquip, purchaseItem } from "../shop-api";
import type { Equipped, Shop, ShopItem, ShopSlot } from "../types";
import { useDaylight } from "../use-daylight";
import { shopKey, useShop } from "../use-shop";
import CampScene from "./camp-scene";

/** 로그인하고 나면 상점으로 돌아온다. */
const rememberShop = () => {
  document.cookie = `${AFTER_LOGIN_COOKIE}=/shop; path=/; max-age=600; samesite=lax`;
};

const count = (value: number) => value.toLocaleString("ko-KR");

export default function ShopScreen() {
  const identity = useChatIdentity();
  const day = useDaylight();

  if (identity.isError && identity.error instanceof ApiError && identity.error.status === 401) {
    return <GuestShop day={day} />;
  }
  if (identity.isError) return <LoadFailed retry={() => void identity.refetch()} />;
  if (!identity.isFetchedAfterMount || !identity.data) return <ShopSkeleton />;
  return <Store key={identity.data.userId} userId={identity.data.userId} day={day} />;
}

/** 비로그인: 상점 정보를 요청하지 않고 기본 그림과 로그인 버튼만 보여 준다. */
function GuestShop({ day }: { day: boolean }) {
  return (
    <main className="flex flex-1 flex-col">
      <ShopTitle day={day} />
      <CampScene equipped={{}} imageOf={() => undefined} stage={4} day={day} />
      <div className="flex flex-col items-center gap-4 p-6">
        <p className="text-title-1 font-title text-fg-neutral">로그인하고 모락이를 꾸며보세요</p>
        <Button asChild size="lg" fullWidth>
          <Link href="/login" onClick={rememberShop}>
            로그인
          </Link>
        </Button>
      </div>
    </main>
  );
}

function ShopTitle({ day, balance }: { day: boolean; balance?: string }) {
  return (
    <div className="pointer-events-none relative z-10 h-0">
      <div className="flex items-center justify-between px-4 pt-[calc(var(--safe-area-top,0px)+12px)]">
        <h1
          className={cn(
            "text-title-2 font-title transition-colors duration-[1500ms]",
            day ? "text-fg-neutral" : "text-fg-inverse",
          )}
        >
          상점
        </h1>
        {balance !== undefined && (
          <p className="bg-surface-primary rounded-max text-label-lg font-title text-fg-neutral flex h-9 items-center gap-1.5 px-3">
            <Image src="/images/icon-wood.svg" alt="" width={18} height={18} />
            <span className="sr-only">보유 장작</span>
            {balance}
          </p>
        )}
      </div>
    </div>
  );
}

function ShopSkeleton() {
  return (
    <main aria-busy="true" aria-label="상점을 불러오는 중" className="flex flex-1 flex-col gap-4">
      <Skeleton className="aspect-[390/458] w-full" />
      <div className="grid grid-cols-4 gap-3 px-4">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="rounded-12 aspect-square" />
        ))}
      </div>
    </main>
  );
}

function LoadFailed({ retry }: { retry: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4">
      <p className="text-label-lg text-fg-neutral">
        <span className="sr-only">보유 장작</span>-
      </p>
      <p className="text-body-md text-fg-tertiary">정보를 불러오지 못했어요.</p>
      <Button variant="outline" size="md" onClick={retry}>
        다시 시도
      </Button>
    </main>
  );
}

function Store({ userId, day }: { userId: number; day: boolean }) {
  const shop = useShop(userId);
  if (shop.data) return <Camp userId={userId} shop={shop.data} day={day} />;
  if (shop.isError) return <LoadFailed retry={() => void shop.refetch()} />;
  return <ShopSkeleton />;
}

function Camp({ userId, shop, day }: { userId: number; shop: Shop; day: boolean }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"outfit" | "camp">("outfit");
  const [tryOn, setTryOn] = useState<Equipped>({});
  const [picked, setPicked] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [confirming, setConfirming] = useState<{ code: string; price: number } | null>(null);
  const [pending, setPending] = useState(false);
  const [celebrate, setCelebrate] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const equipQueue = useRef<Promise<unknown>>(Promise.resolve());
  /** 화면이 다시 그려지기 전의 연타도 한 번만 보낸다. */
  const buying = useRef(false);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const showToast = (message: string) => {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), 2_400);
  };

  const patchShop = (change: (current: Shop) => Shop) =>
    queryClient.setQueryData<Shop>(shopKey(userId), (current) => current && change(current));
  const reload = () => queryClient.invalidateQueries({ queryKey: shopKey(userId) });
  /** 마이페이지의 옷과 장작이 바로 반영되게 한다. */
  const refreshProfile = () => {
    void queryClient.invalidateQueries({ queryKey: recordKeys.myRecords(userId) });
    void queryClient.invalidateQueries({ queryKey: recordKeys.woodBalance(userId) });
    void queryClient.invalidateQueries({ queryKey: recordKeys.woodLedger(userId) });
  };

  const items = new Map(shop.items.map((item) => [item.code, item]));
  const selected = picked ? items.get(picked) : undefined;
  const tryingOn = Object.keys(tryOn).length > 0;
  const owned = shop.items.filter((item) => item.owned).length;
  const shelf = shop.items.filter((item) => (item.slot === "OUTFIT") === (tab === "outfit"));
  const confirmingItem = confirming ? items.get(confirming.code) : undefined;
  const priceChanged = !!confirmingItem && confirmingItem.price !== confirming?.price;

  const dropTryOn = (slot: ShopSlot) =>
    setTryOn((current) => {
      const next = { ...current };
      delete next[slot];
      return next;
    });

  /** 산 상품 꾸미기·빼기. 먼저 화면에 반영하고 저장에 실패하면 되돌린다. 누른 순서대로 저장한다. */
  const equip = (slot: ShopSlot, code: string | null) => {
    dropTryOn(slot);
    patchShop((current) => {
      const equipped = { ...current.equipped };
      if (code) equipped[slot] = code;
      else delete equipped[slot];
      return { ...current, equipped };
    });
    equipQueue.current = equipQueue.current
      .then(() => changeEquip(userId, slot, code))
      .then(refreshProfile)
      .catch(() => {
        showToast("저장하지 못했어요. 다시 시도해 주세요.");
        return reload();
      });
  };

  const tap = (item: ShopItem) => {
    const trying = tryOn[item.slot] === item.code;
    setPicked(item.code);
    if (item.owned) {
      const wearing = shop.equipped[item.slot] === item.code && !tryOn[item.slot];
      equip(item.slot, wearing ? null : item.code);
    } else if (trying) {
      dropTryOn(item.slot);
      setPicked(null);
    } else {
      setTryOn((current) => ({ ...current, [item.slot]: item.code }));
    }
  };

  const cancelTryOn = () => {
    setTryOn({});
    setPicked(null);
  };

  const buy = async () => {
    if (!confirmingItem || buying.current) return;
    buying.current = true;
    const item = confirmingItem;
    const input = { itemCode: item.code, price: item.price, requestId: createUuid() };
    setConfirming({ code: item.code, price: item.price });
    setPending(true);
    try {
      await equipQueue.current;
      const result = await confirmPurchase((signal) => purchaseItem(userId, input, signal));
      patchShop((current) => ({
        ...current,
        woodBalance: result.woodBalance,
        equipped: result.equipped,
        items: current.items.map((each) => ({
          ...each,
          owned: result.ownedItemCodes.includes(each.code),
        })),
      }));
      dropTryOn(item.slot);
      setConfirming(null);
      setCelebrate((value) => value + 1);
      showToast(`${withSubject(item.name)} 생겼어요`);
      refreshProfile();
    } catch (error) {
      if (error instanceof ApiError && error.code === "SHOP_004") {
        await reload();
        const fresh = queryClient.getQueryData<Shop>(shopKey(userId));
        const price = fresh?.items.find((each) => each.code === item.code)?.price;
        // 새 가격도 살 수 있으면 창을 연 채 다시 보여 주고, 모자라면 닫는다.
        if (price === undefined || !fresh || fresh.woodBalance < price) {
          setConfirming(null);
          showToast("장작이 모자라요.");
        }
      } else {
        const failure = describeFailure(error);
        setConfirming(null);
        if (failure.dropTryOn) dropTryOn(item.slot);
        showToast(failure.message);
        await reload();
        refreshProfile();
      }
    } finally {
      buying.current = false;
      setPending(false);
    }
  };

  return (
    <main className="flex flex-1 flex-col">
      {toast && (
        <p
          role="status"
          className="bg-surface-inverse text-fg-inverse text-body-sm rounded-8 motion-safe:animate-fade-in fixed inset-x-4 top-[calc(var(--safe-area-top,0px)+56px)] z-50 mx-auto max-w-[343px] px-4 py-3 text-center"
        >
          {toast}
        </p>
      )}
      <div className="bg-surface-primary sticky top-0 z-20">
        <ShopTitle day={day} balance={count(shop.woodBalance)} />
        <div className="relative">
          <CampScene
            equipped={{ ...shop.equipped, ...tryOn }}
            imageOf={(code) => items.get(code)?.imageUrl}
            stage={preview ? 5 : shop.morakiStage}
            day={day}
            celebrate={celebrate}
            className="mx-auto max-w-[calc(56dvh*0.85)]"
          />
          <div className="absolute inset-x-4 bottom-3 flex items-center justify-between gap-2">
            {tryingOn ? (
              <Button variant="outline" size="sm" onClick={cancelTryOn}>
                입어보기 취소
              </Button>
            ) : (
              <p className="text-label-md font-title text-fg-inverse drop-shadow-[0_1px_2px_black]">
                {preview
                  ? "인증률 95%가 되면 이 모습"
                  : `모은 아이템 ${owned}/${shop.items.length}`}
              </p>
            )}
            {shop.morakiStage !== 5 && (
              <Button variant="outline" size="sm" onClick={() => setPreview((value) => !value)}>
                {preview ? "지금 모습 보기" : "활활 타는 모습 보기"}
              </Button>
            )}
          </div>
        </div>
        <div role="tablist" className="flex gap-6 px-4 pt-3">
          {(
            [
              ["outfit", "옷"],
              ["camp", "캠핑장"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={cn(
                "text-label-lg font-title min-h-11 border-b-2",
                tab === value
                  ? "border-line-brand text-fg-neutral"
                  : "text-fg-tertiary border-transparent",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <ul className="grid grid-cols-4 gap-y-4 px-3 py-4">
        {shelf.map((item) => {
          const chosen = tryOn[item.slot] === item.code;
          const state = !item.owned
            ? count(item.price)
            : shop.equipped[item.slot] === item.code
              ? "꾸미는 중"
              : "내 것";
          return (
            <li key={item.code}>
              <button
                type="button"
                aria-pressed={chosen || shop.equipped[item.slot] === item.code}
                onClick={() => tap(item)}
                disabled={pending}
                className="flex w-full flex-col items-center gap-1"
              >
                <span
                  className={cn(
                    "border-line-strong flex h-[86px] w-full items-end justify-center border-b-4 px-1",
                    chosen && "bg-surface-brand-subtle rounded-t-20",
                  )}
                >
                  <img
                    src={item.imageUrl}
                    alt=""
                    className={cn(
                      "max-h-[82px] max-w-full object-contain",
                      chosen && "motion-safe:animate-shop-hop",
                    )}
                  />
                </span>
                <span className="text-label-sm font-title text-fg-neutral break-keep">
                  {item.name}
                </span>
                <span className="text-label-sm text-fg-tertiary flex items-center gap-1">
                  {!item.owned && (
                    <Image src="/images/icon-wood.svg" alt="장작" width={14} height={14} />
                  )}
                  {state}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {selected && (
        <div className="bg-surface-primary border-line-subtle sticky bottom-[calc(70px+var(--safe-area-bottom))] z-20 mt-auto border-t p-4">
          {selected.owned ? (
            <p className="text-body-sm text-fg-secondary text-center">
              {shop.equipped[selected.slot] === selected.code
                ? "지금 꾸미는 중이에요. 다시 누르면 빼요"
                : "가지고 있어요. 다시 누르면 꾸며요"}
            </p>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <p className="text-label-lg font-title text-fg-neutral">
                {selected.name} · 장작 {count(selected.price)}
              </p>
              <Button
                size="md"
                disabled={shop.woodBalance < selected.price}
                onClick={() => setConfirming({ code: selected.code, price: selected.price })}
              >
                {shop.woodBalance < selected.price ? "장작이 모자라요" : "데려오기"}
              </Button>
            </div>
          )}
        </div>
      )}

      {confirmingItem && (
        <BottomSheet
          open
          dismissible={!pending}
          onOpenChange={(open) => !open && !pending && setConfirming(null)}
          title={`${withObject(confirmingItem.name)} 데려올까요?`}
        >
          <p className="text-body-md text-fg-secondary">
            장작 {count(confirmingItem.price)}개를 쓰고{" "}
            {count(Math.max(shop.woodBalance - confirmingItem.price, 0))}개가 남아요.
          </p>
          {priceChanged && (
            <p role="alert" className="text-body-sm text-fg-brand-strong">
              가격이 바뀌었어요. 다시 확인해 주세요.
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="lg"
              disabled={pending}
              onClick={() => setConfirming(null)}
            >
              더 볼게요
            </Button>
            <Button size="lg" disabled={pending} onClick={() => void buy()}>
              {pending ? "처리 중" : "데려오기"}
            </Button>
          </div>
        </BottomSheet>
      )}
    </main>
  );
}
