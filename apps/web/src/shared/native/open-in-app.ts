/**
 * 카카오톡 인앱 브라우저에서 공유 링크(초대·챌린지 상세)를 열었을 때 앱으로 넘기는 주소.
 * 공유 링크는 웹 주소라 유니버설 링크·앱 링크가 없으면 앱이 열리지 않는다.
 * 카카오톡 인앱에서는 앱의 커스텀 스킴(iOS) 또는 intent:// 스킴(Android)으로 앱을 연다.
 * 경로 규약은 앱의 deeplink.ts(fromSchemeUrl)와 같아야 한다: morak://invite/{코드}, morak://challenges/{id}
 */
const APP_SCHEME = "morak";
const ANDROID_PACKAGE = "kr.ject.morak";
const APP_PATH = /^\/(invite\/[A-Za-z0-9]{1,32}|challenges\/\d{1,18})\/?$/;

/**
 * 앱을 여는 주소. 카카오톡 인앱이 아니거나 앱으로 넘길 경로가 아니면 null.
 * Android는 앱이 없을 때 fallbackUrl(지금 웹 주소)로 돌아오게 한다.
 */
export const buildAppOpenUrl = (pathname: string, userAgent: string, fallbackUrl: string) => {
  if (!/KAKAOTALK/i.test(userAgent)) return null;
  const target = APP_PATH.exec(pathname)?.[1];
  if (!target) return null;
  if (/Android/i.test(userAgent)) {
    return `intent://${target}#Intent;scheme=${APP_SCHEME};package=${ANDROID_PACKAGE};S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};end`;
  }
  if (/iPhone|iPad|iPod/i.test(userAgent)) return `${APP_SCHEME}://${target}`;
  return null;
};
