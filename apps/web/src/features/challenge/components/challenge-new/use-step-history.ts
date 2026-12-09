"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { canGoBackInApp } from "@/shared/navigation/history";
import type { NavDirection } from "@/shared/ui/directional-transition";

export type Step = 1 | 2 | 3;

const readStep = (): Step | null => {
  const value = Number(new URLSearchParams(window.location.search).get("step"));
  return value === 1 || value === 2 || value === 3 ? value : null;
};

const urlFor = (step: Step | null) => {
  const url = new URL(window.location.href);
  if (step) url.searchParams.set("step", String(step));
  else url.searchParams.delete("step");
  return `${url.pathname}${url.search}${url.hash}`;
};

type Options = {
  /** 1단계에서 뒤로 갈 때 확인이 필요한지(입력이 있는지) */
  shouldConfirmLeave: () => boolean;
  /** 확인이 필요할 때 나가기 확인 모달을 연다 */
  onConfirmLeave: () => void;
  /** 개설이 끝났으면 갈 곳. 있으면 시스템 뒤로가기도 단계를 되돌리지 않고 이곳으로 나간다. */
  doneHref?: string | null;
};

/**
 * 만들기 단계를 브라우저 기록(?step=1·2·3)에 넣는다. 그래서 헤더 뒤로가기뿐 아니라
 * Android 하드웨어 뒤로가기(WebView goBack)·iOS 스와이프·브라우저 뒤로가기도 한 단계씩 되돌아간다.
 *
 * 기록: [만들기 주소] → [?step=1] → [?step=2] → [?step=3]
 * - 처음 들어오면 ?step=1을 하나 쌓는다. 1단계에서 뒤로 가면 [만들기 주소]로 돌아오는데,
 *   입력이 있으면 ?step=1을 다시 쌓고 나가기 확인 모달을 띄우며, 없으면 그대로 이전 화면으로 나간다.
 * - 입력은 화면 상태라 새로 들어오면 비어 있다. ?step=2·3으로 바로 들어와도 1단계부터 한다.
 */
export function useStepHistory({ shouldConfirmLeave, onConfirmLeave, doneHref }: Options) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  // 마지막으로 넘어간 방향. 처음 그릴 때는 null이라 움직이지 않는다.
  const [direction, setDirection] = useState<NavDirection | null>(null);
  const stepRef = useRef<Step>(1);
  const armed = useRef(false);
  const leaving = useRef(false);
  // [만들기 주소] 앞에 앱 안 기록이 있는지. 없으면(딥링크 등) 나갈 때 홈으로 보낸다.
  const baseCanGoBack = useRef(false);
  const confirmRef = useRef({ shouldConfirmLeave, onConfirmLeave, doneHref });
  useEffect(() => {
    confirmRef.current = { shouldConfirmLeave, onConfirmLeave, doneHref };
  });

  const show = (next: Step) => {
    setDirection(next < stepRef.current ? "nav-back" : "nav-forward");
    stepRef.current = next;
    setStep(next);
  };

  /** 만들기 화면을 나간다. 지금 기록은 ?step=1이어야 한다. */
  const leave = () => {
    leaving.current = true;
    if (baseCanGoBack.current) window.history.go(-2);
    else router.replace("/");
  };

  /**
   * 단계 기록을 모두 되감고 [만들기 주소]를 href로 바꾼다.
   * 그래서 이동한 화면에서 뒤로 가면 만들기 화면이 아니라 그 전 화면으로 간다.
   */
  const exitTo = (href: string) => {
    leaving.current = true;
    const depth = readStep() ?? 0;
    const replace = () => setTimeout(() => router.replace(href), 0);
    if (depth === 0) {
      replace();
      return;
    }
    const onArrive = () => {
      window.removeEventListener("popstate", onArrive);
      replace();
    };
    window.addEventListener("popstate", onArrive);
    window.history.go(-depth);
  };

  useEffect(() => {
    // 개발 모드 StrictMode에서 effect가 두 번 돌아도 기록은 한 번만 쌓는다.
    if (!armed.current) {
      armed.current = true;
      window.history.replaceState(window.history.state, "", urlFor(null));
      baseCanGoBack.current = canGoBackInApp();
      window.history.pushState(window.history.state, "", urlFor(1));
    }

    const onPop = () => {
      if (leaving.current) return;
      const done = confirmRef.current.doneHref;
      if (done) {
        exitTo(done);
        return;
      }
      const next = readStep();
      if (next !== null) {
        show(next);
        return;
      }
      // 1단계에서 뒤로 와 [만들기 주소]에 닿았다.
      if (confirmRef.current.shouldConfirmLeave()) {
        window.history.pushState(window.history.state, "", urlFor(1));
        show(1);
        confirmRef.current.onConfirmLeave();
        return;
      }
      leaving.current = true;
      if (baseCanGoBack.current) window.history.back();
      // Next의 popstate 처리가 끝난 뒤에 바꿔야 주소가 되돌아오지 않는다.
      else setTimeout(() => router.replace("/"), 0);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
    // show·exitTo·router는 바뀌어도 같은 일을 한다. 리스너는 한 번만 단다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** "다음": 새 단계를 기록에 쌓는다 */
  const goForward = (next: Step) => {
    window.history.pushState(window.history.state, "", urlFor(next));
    show(next);
  };

  /** 헤더 뒤로가기: 시스템 뒤로가기와 똑같이 기록을 한 칸 되돌린다(1단계는 popstate에서 처리) */
  const goBack = () => {
    if (stepRef.current > 1) {
      window.history.back();
      return;
    }
    if (confirmRef.current.shouldConfirmLeave()) confirmRef.current.onConfirmLeave();
    else leave();
  };

  return { step, direction, goForward, goBack, leave, exitTo };
}
