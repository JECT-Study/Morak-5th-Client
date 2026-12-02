"use client";

import { UserRound } from "lucide-react";
import { useState } from "react";

import { cn } from "@/shared/lib/utils";

export function Avatar({
  imageUrl,
  className,
  iconClassName,
}: {
  imageUrl?: string | null;
  className?: string;
  iconClassName?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return (
    <span
      aria-hidden
      className={cn(
        "bg-surface-tertiary text-icon-sub relative flex shrink-0 items-center justify-center overflow-hidden rounded-full",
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
      ) : (
        <UserRound aria-hidden className={cn("size-1/2", iconClassName)} />
      )}
    </span>
  );
}
