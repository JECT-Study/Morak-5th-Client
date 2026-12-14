import { describe, expect, it } from "vitest";

import { buildAppOpenUrl } from "../open-in-app";

const IOS_KAKAO =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 10.8.0";
const ANDROID_KAKAO =
  "Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36 KAKAOTALK 10.8.0";
const IOS_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const fallback = "https://morak.test/invite/AB12CD";

describe("buildAppOpenUrl", () => {
  it("iOS 카카오톡에서는 커스텀 스킴으로 연다", () => {
    expect(buildAppOpenUrl("/invite/AB12CD", IOS_KAKAO, fallback)).toBe("morak://invite/AB12CD");
    expect(buildAppOpenUrl("/challenges/42", IOS_KAKAO, fallback)).toBe("morak://challenges/42");
  });

  it("Android 카카오톡에서는 패키지와 대체 주소를 붙인 intent로 연다", () => {
    expect(buildAppOpenUrl("/invite/AB12CD", ANDROID_KAKAO, fallback)).toBe(
      `intent://invite/AB12CD#Intent;scheme=morak;package=kr.ject.morak;S.browser_fallback_url=${encodeURIComponent(fallback)};end`,
    );
  });

  it("카카오톡 인앱이 아니면 열지 않는다", () => {
    expect(buildAppOpenUrl("/invite/AB12CD", IOS_SAFARI, fallback)).toBeNull();
  });

  it("공유 링크 경로가 아니면 열지 않는다", () => {
    expect(buildAppOpenUrl("/", IOS_KAKAO, fallback)).toBeNull();
    expect(buildAppOpenUrl("/invite", IOS_KAKAO, fallback)).toBeNull();
    expect(buildAppOpenUrl("/challenges/new", IOS_KAKAO, fallback)).toBeNull();
    expect(buildAppOpenUrl("/invite/AB%2F..", IOS_KAKAO, fallback)).toBeNull();
  });
});
