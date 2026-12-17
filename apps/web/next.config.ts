import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 실기기(Expo WebView)에서 PC IP로 접속할 때 개발 서버가 JS·HMR 요청을 막지 않게 허용한다. 예) 192.168.0.10
  allowedDevOrigins: (process.env.ALLOWED_DEV_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  // 카카오 프로필 사진은 http 주소로 저장돼 있다. 브라우저는 https로 바꿔 불러오지만 Android WebView는 차단하므로
  // 운영에서는 http 요청을 https로 올린다. 개발 서버는 http(PC IP 접속)라 넣지 않는다.
  async headers() {
    if (process.env.NODE_ENV !== "production") return [];
    return [
      {
        source: "/:path*",
        headers: [{ key: "Content-Security-Policy", value: "upgrade-insecure-requests" }],
      },
    ];
  },
  // 워크스페이스 패키지는 TS 소스 그대로 배포되므로 Next가 함께 컴파일한다.
  transpilePackages: ["@morak/bridge"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
