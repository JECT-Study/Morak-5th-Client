import {
  BRIDGE_VERSION,
  parseWebToApp,
  toInjectedScript,
  type AppFeature,
  type AppToWeb,
  type WebToApp,
} from "@morak/bridge";
import * as SplashScreen from "expo-splash-screen";
import { NavigationBar } from "expo-navigation-bar";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState, type ComponentType, type Ref } from "react";
import { AppState, BackHandler, Linking, Platform, Pressable, Share, Text } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  WebView as RNWebView,
  type WebViewMessageEvent,
  type WebViewProps,
} from "react-native-webview";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";

import { hasRewardedAdUnit, initializeAds, showRewardedAd } from "./ads";
import { fromSchemeUrl, initDeepLinks } from "./deeplink";
import { getNotificationPath, getPushPermission, getPushToken } from "./push";

// react-native-webview의 기본 제네릭(P = undefined) 때문에 최신 TS에서 props가 never로 계산된다.
// 동작은 그대로 두고 타입만 바로잡는다.
type WebViewHandle = RNWebView<object>;
const WebView = RNWebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebViewHandle> }>;

// 실기기에서는 PC의 LAN IP를 넣는다. 예) EXPO_PUBLIC_WEB_URL=http://192.168.0.10:3000
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? "http://localhost:3000";
const WEB_ORIGIN = new URL(WEB_URL).origin;
const APP_VERSION = "1.0.0";

SplashScreen.preventAutoHideAsync();

export default function App() {
  const webRef = useRef<WebViewHandle>(null);
  const canGoBack = useRef(false);
  const [offline, setOffline] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // iOS는 앱이 백그라운드에 있거나 메모리가 부족하면 WebView의 화면 프로세스만 꺼 버린다.
  // 그대로 두면 돌아왔을 때 하얀 화면만 남아서(앱을 완전히 종료해야 다시 뜬다) WebView를 새로 만든다.
  // Android의 렌더러 종료도 같다.
  const remountWeb = useCallback(() => setReloadKey((key) => key + 1), []);

  // 웹이 READY를 보내기 전(앱이 알림으로 켜진 직후 등)에 들어온 이동 경로는 모아 뒀다가 보낸다.
  const webReady = useRef(false);
  const pendingPath = useRef<string | null>(null);

  const sendToWeb = useCallback((message: AppToWeb) => {
    webRef.current?.injectJavaScript(toInjectedScript(message));
  }, []);

  // 광고·딥링크 SDK 초기화가 끝났는지. 초기화는 READY보다 늦을 수 있어서 끝나면 APP_INFO를 한 번 더 보낸다.
  const adsReady = useRef(false);
  const deepLinkReady = useRef(false);
  const sendAppInfo = useCallback(() => {
    const features: AppFeature[] = ["share", "push", "pushPermission"];
    if (adsReady.current) features.push("ad");
    if (deepLinkReady.current) features.push("deeplink");
    sendToWeb({
      type: "APP_INFO",
      bridgeVersion: BRIDGE_VERSION,
      appVersion: APP_VERSION,
      features,
    });
  }, [sendToWeb]);

  const sendPushPermission = useCallback(() => {
    getPushPermission()
      .then((status) => sendToWeb({ type: "PUSH_PERMISSION", status }))
      // 권한을 읽지 못하면 보내지 않는다. 웹은 상태를 모르면 안내를 띄우지 않는다.
      .catch(() => undefined);
  }, [sendToWeb]);

  const openPath = useCallback(
    (path: string) => {
      if (webReady.current) sendToWeb({ type: "OPEN_URL", path });
      else pendingPath.current = path;
    },
    [sendToWeb],
  );

  const handleWebMessage = useCallback(
    (message: WebToApp) => {
      switch (message.type) {
        case "READY": {
          SplashScreen.hideAsync();
          webReady.current = true;
          sendAppInfo();
          // 앱이 꺼져 있다가 알림을 눌러 켜진 경우, 그 알림의 경로로 보낸다.
          const lastResponse = Notifications.getLastNotificationResponse();
          const path = pendingPath.current ?? (lastResponse && getNotificationPath(lastResponse));
          pendingPath.current = null;
          Notifications.clearLastNotificationResponse();
          if (path) sendToWeb({ type: "OPEN_URL", path });
          break;
        }
        case "SHARE":
          // iOS는 url을 따로 받지만 Android는 message만 보여 준다. Android에서는 링크를 message에 넣는다
          // (안 그러면 초대 링크 없이 제목만 공유된다).
          Share.share(
            Platform.OS === "ios"
              ? { url: message.url, message: message.title ?? message.url }
              : { message: message.title ? `${message.title}\n${message.url}` : message.url },
          );
          break;
        case "REQUEST_PUSH_TOKEN":
          getPushToken(message.prompt).then(({ status, token }) =>
            sendToWeb({ type: "PUSH_TOKEN", id: message.id, status, token }),
          );
          break;
        case "SHOW_REWARDED_AD":
          showRewardedAd({ userId: message.userId, token: message.token }).then((result) =>
            sendToWeb({ type: "AD_RESULT", id: message.id, ...result }),
          );
          break;
        case "GET_PUSH_PERMISSION":
          sendPushPermission();
          break;
        case "OPEN_NOTIFICATION_SETTINGS":
          // 기기 설정의 이 앱 화면을 연다(알림 항목이 있다). 돌아오면 아래 AppState 구독이 권한을 다시 보낸다.
          Linking.openSettings().catch(() => undefined);
          break;
        case "HAPTIC":
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
      }
    },
    [sendToWeb, sendAppInfo, sendPushPermission],
  );

  const onMessage = (event: WebViewMessageEvent) => {
    // 우리 웹이 보낸 메시지만 처리한다.
    if (!event.nativeEvent.url.startsWith(WEB_ORIGIN)) return;
    const message = parseWebToApp(event.nativeEvent.data);
    if (message) handleWebMessage(message);
  };

  // 광고 SDK는 앱 시작 때 한 번 초기화한다. 초기화에 성공하고 광고 단위 ID가 있어야 웹에 "ad" 기능을 알린다.
  useEffect(() => {
    initializeAds().then((ok) => {
      if (!ok || !hasRewardedAdUnit()) return;
      adsReady.current = true;
      if (webReady.current) sendAppInfo();
    });
  }, [sendAppInfo]);

  // OneLink 딥링크(직접·지연)는 푸시 탭과 같이 웹 경로로 바꿔 OPEN_URL로 보낸다(웹이 준비되기 전이면 모아 둔다).
  // 개발 키가 없거나 초기화에 실패한 빌드는 웹에 "deeplink" 기능을 알리지 않는다.
  useEffect(() => {
    initDeepLinks(openPath).then((ok) => {
      if (!ok) return;
      deepLinkReady.current = true;
      if (webReady.current) sendAppInfo();
    });
  }, [openPath, sendAppInfo]);

  // 커스텀 스킴 링크(카카오톡 인앱에서 웹이 여는 morak://...)도 웹 경로로 보낸다.
  // 링크로 앱이 켜졌으면 getInitialURL, 이미 켜져 있었으면 url 이벤트로 온다.
  useEffect(() => {
    const open = (url: string | null | undefined) => {
      const path = url && fromSchemeUrl(url);
      if (path) openPath(path);
    };
    Linking.getInitialURL().then(open);
    const subscription = Linking.addEventListener("url", ({ url }) => open(url));
    return () => subscription.remove();
  }, [openPath]);

  // 앱을 보고 있을 때 푸시가 오면 웹에 알려 알림 목록·종 아이콘을 바로 갱신하게 한다.
  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener(() => {
      if (webReady.current) sendToWeb({ type: "PUSH_RECEIVED" });
    });
    return () => subscription.remove();
  }, [sendToWeb]);

  // 앱을 쓰는 중이거나 백그라운드에서 알림을 누르면 그 경로로 보낸다.
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const path = getNotificationPath(response);
      if (!path) return;
      Notifications.clearLastNotificationResponse();
      openPath(path);
    });
    return () => subscription.remove();
  }, [openPath]);

  // 기기 설정에서 알림 권한을 바꾸고 돌아올 수 있어서, 앱이 앞으로 올 때마다 권한 상태를 웹에 알린다.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && webReady.current) sendPushPermission();
    });
    return () => subscription.remove();
  }, [sendPushPermission]);

  // Android 하드웨어 뒤로가기는 웹 기록부터 되돌린다.
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!canGoBack.current) return false;
      webRef.current?.goBack();
      return true;
    });
    return () => subscription.remove();
  }, []);

  if (offline) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12 }}>
          <Text style={{ fontSize: 16 }}>인터넷 연결을 확인해주세요</Text>
          <Pressable
            onPress={() => {
              setOffline(false);
              setReloadKey((key) => key + 1);
            }}
            style={{
              paddingHorizontal: 20,
              paddingVertical: 10,
              backgroundColor: "#30302E",
              borderRadius: 8,
            }}
          >
            <Text style={{ color: "#fff" }}>다시 시도</Text>
          </Pressable>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }} edges={["top", "bottom"]}>
        <StatusBar style="dark" />
        <NavigationBar style="dark" />
        <WebView
          key={reloadKey}
          ref={webRef}
          source={{ uri: WEB_URL }}
          originWhitelist={[
            `${WEB_ORIGIN}*`,
            "https://kauth.kakao.com*",
            "https://accounts.kakao.com*",
            "http://localhost:3000*",
          ]}
          onMessage={onMessage}
          onNavigationStateChange={(state) => {
            canGoBack.current = state.canGoBack;
          }}
          onShouldStartLoadWithRequest={(request) => {
            if (__DEV__ && request.url.startsWith("http://localhost:3000/")) {
              const fixed = request.url.replace("http://localhost:3000", WEB_ORIGIN);
              webRef.current?.injectJavaScript(`location.replace(${JSON.stringify(fixed)}); true;`);
              return false; // 원래 localhost 이동은 막는다
            }
            if (request.url.startsWith(WEB_ORIGIN) || request.url.startsWith("about:")) return true;
            // 카카오 로그인 화면은 WebView 안에서 연다. 그래야 쿠키가 WebView에 남는다.
            if (
              request.url.startsWith("https://kauth.kakao.com/") ||
              request.url.startsWith("https://accounts.kakao.com/")
            ) {
              return true;
            }
            // 외부 링크는 시스템 브라우저로 연다.
            Linking.openURL(request.url);
            return false;
          }}
          onLoadEnd={() => SplashScreen.hideAsync()}
          onError={() => setOffline(true)}
          onContentProcessDidTerminate={remountWeb}
          onRenderProcessGone={remountWeb}
          allowsBackForwardNavigationGestures
          setSupportMultipleWindows={false}
          sharedCookiesEnabled
          bounces={false}
          // iOS 키보드 위의 막대(화살표·체크 버튼)를 없앤다. 키보드는 웹에서 바깥을 눌러 내린다(KeyboardDismiss).
          hideKeyboardAccessoryView
          // 개발 빌드에서만 맥 Safari 인스펙터로 WebView를 볼 수 있게 한다.
          webviewDebuggingEnabled={__DEV__}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
