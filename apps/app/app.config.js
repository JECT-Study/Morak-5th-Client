/**
 * app.json을 그대로 쓰되, 빌드 환경에 따라 달라지는 값만 바꾼다.
 * - 안드로이드 푸시 설정 파일 경로: google-services.json은 git에 올리지 않아서 EAS 클라우드 빌드에는 없다.
 *   EAS에서는 비밀 파일 변수 GOOGLE_SERVICES_JSON(파일 경로)을, 로컬에서는 app.json의 경로를 쓴다.
 * - AdMob 앱 ID: 실제 ID는 저장소에 두지 않는다. 빌드 환경변수 ADMOB_ANDROID_APP_ID·ADMOB_IOS_APP_ID로 넣고,
 *   없으면 app.json의 구글 테스트 앱 ID를 쓴다.
 * - AppsFlyer OneLink 도메인: 빌드 환경변수 APPSFLYER_ONELINK_HOST(예: morak.onelink.me)와
 *   APPSFLYER_ONELINK_PATH(OneLink 템플릿 ID 경로, 예: /AbCd)를 넣으면 iOS 유니버설 링크(associatedDomains)와
 *   Android 앱 링크(intentFilters)가 설정된다. 없으면 설정하지 않는다(커스텀 스킴 morak://만 열린다).
 *   iOS·Android 검증 파일은 AppsFlyer가 이 도메인에서 서빙한다(위키 D-50).
 * @param {{ config: import("expo/config").ExpoConfig }} context
 */
const ADMOB_PLUGIN = "react-native-google-mobile-ads";

const ONELINK_HOST = process.env.APPSFLYER_ONELINK_HOST;
const ONELINK_PATH = process.env.APPSFLYER_ONELINK_PATH;

/** OneLink 도메인이 설정된 빌드에서만 넣는 네이티브 링크 설정 */
const oneLinkIos = ONELINK_HOST ? { associatedDomains: [`applinks:${ONELINK_HOST}`] } : {};
const oneLinkIntentFilters = ONELINK_HOST
  ? [
      {
        action: "VIEW",
        autoVerify: true,
        data: [
          {
            scheme: "https",
            host: ONELINK_HOST,
            ...(ONELINK_PATH && { pathPrefix: ONELINK_PATH }),
          },
        ],
        category: ["BROWSABLE", "DEFAULT"],
      },
    ]
  : [];

module.exports = ({ config }) => ({
  ...config,
  ios: {
    ...config.ios,
    ...oneLinkIos,
  },
  android: {
    ...config.android,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? config.android?.googleServicesFile,
    intentFilters: [...(config.android?.intentFilters ?? []), ...oneLinkIntentFilters],
  },
  plugins: config.plugins?.map((plugin) => {
    if (!Array.isArray(plugin) || plugin[0] !== ADMOB_PLUGIN) return plugin;
    return [
      ADMOB_PLUGIN,
      {
        ...plugin[1],
        androidAppId: process.env.ADMOB_ANDROID_APP_ID || plugin[1]?.androidAppId,
        iosAppId: process.env.ADMOB_IOS_APP_ID || plugin[1]?.iosAppId,
      },
    ];
  }),
});
