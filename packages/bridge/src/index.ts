/**
 * 웹(Next)과 앱 껍데기(Expo)가 주고받는 메시지 프로토콜.
 * 웹과 앱이 이 파일 하나를 함께 import해서 타입이 어긋나지 않게 한다.
 *
 * - 웹 → 앱: window.ReactNativeWebView.postMessage(JSON 문자열)
 * - 앱 → 웹: injectJavaScript로 window.__onAppMessage(JSON 문자열) 호출
 */

/** 메시지 구조가 바뀌면 올린다. 앱이 APP_INFO로 자신이 아는 버전을 알려준다. */
export const BRIDGE_VERSION = 3;

/** 앱 껍데기가 지원할 수 있는 기능. 오래된 앱은 일부만 지원할 수 있다. */
export type AppFeature = "haptic" | "share" | "push" | "deeplink" | "ad" | "pushPermission";

/**
 * 푸시 알림을 받을 수 있는 상태.
 * - granted: 권한 허용, token에 Expo 푸시 토큰이 있다.
 * - denied: 사용자가 거부했다. 앱 안에서 다시 물을 수 없으니 기기 설정으로 안내한다.
 * - unavailable: 받을 수 없는 환경(브라우저, 시뮬레이터, 푸시를 붙이지 않은 앱, 토큰 발급 실패).
 */
export type PushStatus = "granted" | "denied" | "unavailable";

/**
 * 기기의 알림 권한 상태(토큰 발급과 무관).
 * - granted: 허용
 * - denied: 거부. 한 번이라도 거부했거나(Android 13+는 한 번 거부한 뒤에도 다시 물을 수 있지만 거부로 본다),
 *   권한은 있어도 기기 설정에서 앱 알림을 끈 경우. 웹은 알림 꺼짐 안내와 설정 열기를 보인다.
 * - undetermined: 아직 묻지 않았다.
 */
export type PushPermission = "granted" | "denied" | "undetermined";

/**
 * expo-notifications 권한 응답의 status를 브리지 값으로 바꾼다. canAskAgain은 보지 않는다.
 * Android 13+에서 한 번 거부하면 status는 "denied", canAskAgain은 true라서 canAskAgain으로 나누면 거부를 놓친다.
 * 모르는 값은 켜져 있다고 볼 수 없어 denied로 본다.
 */
export const toPushPermission = (status: string): PushPermission =>
  status === "granted" || status === "undetermined" ? status : "denied";

/**
 * 보상형 광고 시청 결과.
 * - rewarded: 구글이 보상을 인정했다(EARNED_REWARD). 포인트는 구글이 서버로 보내는 SSV 알림으로 지급된다.
 * - closed: 보상을 받기 전에 광고를 닫았다.
 * - failed: 광고를 불러오거나 보여주다 오류가 났다.
 * - unavailable: 광고를 쓸 수 없는 앱·환경(광고 단위 ID가 없는 빌드, SDK 초기화 실패 등).
 */
export type AdStatus = "rewarded" | "closed" | "failed" | "unavailable";

export type AdResult = { status: AdStatus; errorCode?: string };

export type WebToApp =
  | { type: "READY" }
  | { type: "HAPTIC"; style: "light" | "medium" | "success" }
  | { type: "SHARE"; url: string; title?: string }
  /**
   * Expo 푸시 토큰을 받는다. 같은 id의 PUSH_TOKEN으로 답한다.
   * prompt=true면 아직 묻지 않았을 때 권한 팝업을 띄운다(챌린지 참여·생성 등).
   * prompt=false면 묻지 않고, 이미 허용된 경우에만 토큰을 준다(로그인·앱 실행 시 조용한 재등록).
   */
  | { type: "REQUEST_PUSH_TOKEN"; id: string; prompt: boolean }
  /**
   * 보상형 광고를 보여준다. 같은 id의 AD_RESULT로 한 번만 답한다.
   * userId·token은 구글이 서버(SSV)로 보내는 알림에 그대로 실려 서버가 주인과 시청 토큰을 확인한다.
   * 앱은 두 값을 SSV 옵션(userId, customData)에 그대로 넣는다.
   * - userId: 로그인한 사용자의 Spring 사용자 ID 문자열
   * - token: 광고 시청 시작 API(POST /ads/reward-sessions)가 준 시청 토큰
   */
  | { type: "SHOW_REWARDED_AD"; id: string; userId: string; token: string }
  /** 알림 권한 상태를 묻는다. PUSH_PERMISSION으로 답한다("pushPermission" 기능이 있는 앱만). */
  | { type: "GET_PUSH_PERMISSION" }
  /** 기기 설정의 이 앱 화면(알림 설정)을 연다("pushPermission" 기능이 있는 앱만). */
  | { type: "OPEN_NOTIFICATION_SETTINGS" };

export type AppToWeb =
  | { type: "APP_INFO"; bridgeVersion: number; appVersion: string; features: AppFeature[] }
  /** REQUEST_PUSH_TOKEN 응답. status가 granted일 때만 token이 있다. */
  | { type: "PUSH_TOKEN"; id: string; status: PushStatus; token: string | null }
  /** 딥링크·알림 탭으로 열 웹 경로. 예) "/challenges/12" */
  | { type: "OPEN_URL"; path: string }
  /** 앱을 보고 있을 때 푸시가 왔다. 웹은 알림·관련 화면 데이터를 다시 불러온다. */
  | { type: "PUSH_RECEIVED" }
  /** SHOW_REWARDED_AD 응답. rewarded여도 포인트는 서버 알림(SSV)이 올 때 지급되므로 몇 초 늦을 수 있다. */
  | ({ type: "AD_RESULT"; id: string } & AdResult)
  /**
   * 알림 권한 상태. GET_PUSH_PERMISSION에 답할 때, 그리고 앱이 다시 앞으로 올 때마다 보낸다
   * (기기 설정에서 권한을 바꾸고 돌아온 경우를 반영한다).
   */
  | { type: "PUSH_PERMISSION"; status: PushPermission };

const WEB_TO_APP_TYPES: ReadonlySet<string> = new Set<WebToApp["type"]>([
  "READY",
  "HAPTIC",
  "SHARE",
  "REQUEST_PUSH_TOKEN",
  "SHOW_REWARDED_AD",
  "GET_PUSH_PERMISSION",
  "OPEN_NOTIFICATION_SETTINGS",
]);

const APP_TO_WEB_TYPES: ReadonlySet<string> = new Set<AppToWeb["type"]>([
  "APP_INFO",
  "PUSH_TOKEN",
  "OPEN_URL",
  "PUSH_RECEIVED",
  "AD_RESULT",
  "PUSH_PERMISSION",
]);

const parse = (raw: string): { type?: unknown } | null => {
  try {
    const value: unknown = JSON.parse(raw);
    return typeof value === "object" && value !== null ? (value as { type?: unknown }) : null;
  } catch {
    return null;
  }
};

/** 앱이 웹에서 받은 문자열을 검증한다. 모르는 타입이면 null. */
export const parseWebToApp = (raw: string): WebToApp | null => {
  const msg = parse(raw);
  return msg && typeof msg.type === "string" && WEB_TO_APP_TYPES.has(msg.type)
    ? (msg as WebToApp)
    : null;
};

/** 웹이 앱에서 받은 문자열을 검증한다. 모르는 타입이면 null. */
export const parseAppToWeb = (raw: string): AppToWeb | null => {
  const msg = parse(raw);
  return msg && typeof msg.type === "string" && APP_TO_WEB_TYPES.has(msg.type)
    ? (msg as AppToWeb)
    : null;
};

/** 앱이 웹에 메시지를 보낼 때 injectJavaScript에 넣을 코드를 만든다. */
export const toInjectedScript = (msg: AppToWeb) =>
  `window.__onAppMessage && window.__onAppMessage(${JSON.stringify(JSON.stringify(msg))}); true;`;
