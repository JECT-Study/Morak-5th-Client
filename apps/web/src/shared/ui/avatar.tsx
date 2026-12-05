"use client";

import { UserRound } from "lucide-react";
import { useState } from "react";

import { cn } from "@/shared/lib/utils";

export function Avatar({
  imageUrl,
  className,
  iconClassName,
  variant = "default",
}: {
  imageUrl?: string | null;
  className?: string;
  iconClassName?: string;
  variant?: "default" | "chat";
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return (
    <span
      aria-hidden
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden",
        variant === "chat"
          ? "bg-surface-selected rounded-12"
          : "bg-surface-tertiary text-icon-sub rounded-full",
        className,
      )}
    >
      {imageUrl && imageUrl !== failedUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          className="size-full object-cover"
          onError={() => setFailedUrl(imageUrl)}
        />
      ) : variant === "chat" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/images/default-avatar.svg" alt="" className="h-5/6 w-5/6 object-contain" />
      ) : (
        <UserRound aria-hidden className={cn("size-1/2", iconClassName)} />
      )}
    </span>
  );
}
