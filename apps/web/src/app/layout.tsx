import type { Metadata, Viewport } from "next";
import "./globals.css";

import Providers from "./providers";

export const metadata: Metadata = {
  metadataBase: new URL("https://morak-web.vercel.app"),
  title: "모락",
  description: "모두 모이면 즐겁다, 함께하는 자기계발 챌린지",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
  },
  openGraph: {
    type: "website",
    url: "https://morak-web.vercel.app",
    siteName: "모락",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "모락" }],
  },
  twitter: { card: "summary_large_image", images: ["/og-image.png"] },
};

// viewport-fit=cover여야 노치·홈 인디케이터 영역에 env(safe-area-inset-*) 값이 들어온다(쓸 때는 globals.css의 --safe-area-* 변수).
// maximum-scale=1: iOS(Safari·앱 WebView)는 16px보다 작은 입력칸에 포커스가 가면 화면을 확대해
// 가로 스크롤이 생긴다. 시안 입력 글자가 14px이라 확대를 막는다. (안드로이드는 손가락 확대도 막힌다)
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="antialiased">
      <body className="bg-surface-tertiary">
        <Providers>
          {/* 모바일 화면 폭으로 가운데 정렬한다. 넓은 화면에서는 양옆에 바깥 배경이 보인다.
              단계 전환 슬라이드처럼 옆에서 들어오는 화면이 가로 스크롤을 만들지 않게 가로 넘침을 자른다. */}
          <div className="max-w-app bg-background-primary mx-auto flex min-h-dvh w-full flex-col overflow-x-clip">
            {children}
          </div>
        </Providers>
      </body>
    </html>
  );
}
