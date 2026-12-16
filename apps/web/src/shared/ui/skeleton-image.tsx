"use client";

import { useState, type ReactNode } from "react";

import { cachedImageUrl, forgetImage, rememberImage } from "@/shared/lib/image-cache";
import { cn } from "@/shared/lib/utils";

import { Skeleton } from "./skeleton";

/**
 * 불러오는 동안 같은 자리에 스켈레톤을 두고, 다 불러오면 이미지로 바꾼다.
 * 로딩 중 `<img>`는 투명하게 둬 WebKit의 깨진 이미지(?)·대체 문구가 보이지 않는다.
 * 주소가 없거나 실패하면 `fallback`(기본: 멈춘 스켈레톤)을 보여 준다.
 * 크기는 className(감싸는 칸)으로 고정한다. 예) <SkeletonImage src={url} className="size-15" />
 */
export function SkeletonImage({
  src,
  alt = "",
  className,
  imgClassName,
  fallback,
}: {
  src: string | null | undefined;
  alt?: string;
  className?: string;
  imgClassName?: string;
  fallback?: ReactNode;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const candidates = src ? [...new Set([cachedImageUrl(src), src])] : [];
  const url = candidates.find((candidate) => !failed.includes(candidate));
  const loaded = url !== undefined && loadedUrl === url;
  const markLoaded = (value: string) => {
    rememberImage(value);
    setLoadedUrl(value);
  };
  return (
    <span className={cn("relative block shrink-0 overflow-hidden", className)}>
      {url === undefined ? (
        (fallback ?? <Skeleton className="absolute inset-0 animate-none rounded-none" />)
      ) : (
        <>
          {!loaded && <Skeleton className="absolute inset-0 rounded-none" />}
          {/* eslint-disable-next-line @next/next/no-img-element -- 서명 URL은 최적화하지 않는다 */}
          <img
            key={url}
            ref={(img) => {
              // 브라우저가 이미 가진 이미지면 그리기 전에 바로 보여 준다(스켈레톤 깜빡임 없음)
              if (img?.complete && img.naturalWidth > 0 && !loaded) markLoaded(url);
            }}
            src={url}
            alt={alt}
            onLoad={() => markLoaded(url)}
            onError={() => {
              forgetImage(url);
              setFailed((list) => [...list, url]);
            }}
            className={cn(
              "size-full object-cover transition-opacity",
              !loaded && "opacity-0",
              imgClassName,
            )}
          />
        </>
      )}
    </span>
  );
}
