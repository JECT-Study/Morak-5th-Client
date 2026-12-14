import AppsFlyer from "react-native-appsflyer";
import { Platform } from "react-native";

/**
 * AppsFlyer OneLink 딥링크(위키 D-50). 링크로 앱이 열리거나(직접), 미설치 상태에서 링크를 눌러 설치한 뒤
 * 첫 실행되면(지연) AppsFlyer가 링크의 deep_link_value·deep_link_sub1을 알려 준다.
 * 이 값을 웹 경로로 바꿔 넘기면 App.tsx가 OPEN_URL로 웹 라우터를 이동시킨다(푸시 탭과 같은 길).
 *
 * 링크 규약(OneLink 쿼리 파라미터, 웹 share-link.ts와 같아야 한다)
 * - deep_link_value=invite,    deep_link_sub1={초대 코드} → /invite/{코드}
 * - deep_link_value=challenge, deep_link_sub1={챌린지 ID} → /challenges/{id}
 *
 * (EXPO_PUBLIC_* 값은 번들러가 이름을 그대로 찾아 바꾸므로 process.env[...]처럼 동적으로 읽지 않는다)
 */
const DEV_KEY = process.env.EXPO_PUBLIC_APPSFLYER_DEV_KEY || undefined;
const IOS_APP_ID = process.env.EXPO_PUBLIC_APPSFLYER_IOS_APP_ID || undefined;

/** 초대 코드 형식(영문·숫자). 서버는 대문자만 받으므로 대문자로 맞춘다(위키 D-41). */
const INVITE_CODE = /^[A-Za-z0-9]{1,32}$/;
const CHALLENGE_ID = /^\d{1,18}$/;

type Params = Record<string, unknown>;

const isParams = (value: unknown): value is Params => typeof value === "object" && value !== null;

const readString = (source: Params, key: string): string | undefined => {
  const value = source[key];
  return typeof value === "string" ? value : undefined;
};

/**
 * AppsFlyer가 준 딥링크 값을 웹 경로로 바꾼다. 모르는 값·형식이 틀린 값은 null.
 * 링크 파라미터는 사용자가 바꿀 수 있는 외부 입력이라, 경로에 넣기 전에 형식을 검사한다.
 */
export function toWebPath(deepLink: unknown): string | null {
  if (!isParams(deepLink)) return null;
  // 플랫폼에 따라 클릭 파라미터가 deepLink 바로 아래 있거나 clickEvent 안에 있다. 둘 다 본다.
  const sources = [deepLink, deepLink.clickEvent].filter(isParams);

  const read = (key: string) => {
    for (const source of sources) {
      const value = readString(source, key);
      if (value !== undefined) return value;
    }
    return undefined;
  };

  const value = read("deep_link_value");
  const sub1 = read("deep_link_sub1")?.trim();
  if (!sub1) return null;

  if (value === "invite" && INVITE_CODE.test(sub1)) {
    return `/invite/${encodeURIComponent(sub1.toUpperCase())}`;
  }
  if (value === "challenge" && CHALLENGE_ID.test(sub1)) {
    return `/challenges/${sub1}`;
  }
  return null;
}

/**
 * 커스텀 스킴 링크(morak://invite/{코드}, morak://challenges/{id})를 웹 경로로 바꾼다. 모르는 링크는 null.
 * 웹의 카카오톡 인앱 앱 열기(open-in-app.ts)가 이 링크로 앱을 연다.
 */
export function fromSchemeUrl(url: string): string | null {
  const match = /^morak:\/\/(invite|challenges)\/([^/?#]+)\/?(?:[?#].*)?$/.exec(url);
  if (!match) return null;
  return toWebPath({
    deep_link_value: match[1] === "invite" ? "invite" : "challenge",
    deep_link_sub1: match[2],
  });
}

/** 이 빌드에 AppsFlyer 개발 키가 있는지. 없으면 웹에 "deeplink" 기능을 알리지 않는다. */
export const hasAppsFlyerKey = () => DEV_KEY !== undefined;

let initializing: Promise<boolean> | null = null;

/**
 * AppsFlyer SDK를 켜고 딥링크를 받으면 onPath로 웹 경로를 넘긴다. 성공하면 true.
 * 실패해도 throw하지 않는다(딥링크가 안 돼도 앱은 떠야 한다). 여러 번 불러도 한 번만 켠다.
 *
 * 순서는 SDK 7의 수동 시작 모델을 따른다: init → 딥링크 리스너 등록 → 세션 준비 → start.
 * start 전에 리스너가 있어야 지연 딥링크(설치 후 첫 실행)를 놓치지 않는다.
 */
export function initDeepLinks(onPath: (path: string) => void): Promise<boolean> {
  initializing ??= start(onPath);
  return initializing;
}

async function start(onPath: (path: string) => void): Promise<boolean> {
  if (!DEV_KEY) return false;
  try {
    // 개발 중에는 SDK 로그를 켠다(OneLink 테스트·디버깅용). 실패해도 연동에는 영향이 없다.
    if (__DEV__) await AppsFlyer.enableDebug({ enabled: true }).catch(() => undefined);

    await AppsFlyer.init({
      devKey: DEV_KEY,
      appId: Platform.OS === "ios" ? (IOS_APP_ID ?? null) : null,
    });
    await AppsFlyer.registerDeepLinkListener({
      onDeepLinking: (data) => {
        if (data.status !== "FOUND") return;
        const path = toWebPath(data.deepLink);
        if (path) onPath(path);
      },
    });
    await AppsFlyer.registerSessionReadyListener(() => {
      void AppsFlyer.start().catch(() => undefined);
    });
    return true;
  } catch {
    return false;
  }
}
