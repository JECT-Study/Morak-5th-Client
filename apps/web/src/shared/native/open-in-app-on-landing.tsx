"use client";

import { useEffect } from "react";

import { buildAppOpenUrl } from "./open-in-app";

const ATTEMPTED_KEY = "morak:open-in-app";

/**
 * 카카오톡으로 받은 공유 링크를 카카오톡 인앱 브라우저에서 열면, 처음 들어온 페이지에서 한 번 앱 열기를 시도한다.
 * 앱이 없으면 그대로 웹에 남는다(Android는 intent의 대체 주소로 같은 페이지에 돌아온다).
 * 같은 탭에서 다시 시도하지 않도록 sessionStorage에 표시해 둔다(대체 주소로 돌아왔을 때 반복 방지).
 */
export default function OpenInAppOnLanding() {
  useEffect(() => {
    if (sessionStorage.getItem(ATTEMPTED_KEY)) return;
    const url = buildAppOpenUrl(location.pathname, navigator.userAgent, location.href);
    if (!url) return;
    sessionStorage.setItem(ATTEMPTED_KEY, "1");
    location.href = url;
  }, []);

  return null;
}
