"use client";

import { cn } from "@/shared/lib/utils";
import { ProfileFillIcon } from "@/shared/ui/icons";

import { SkeletonImage } from "./skeleton-image";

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
  return (
    <span
      aria-hidden
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden",
        variant === "chat"
          ? "bg-surface-selected rounded-12"
          : "bg-surface-tertiary text-icon-sub rounded-12",
        className,
      )}
    >
      <SkeletonImage
        src={imageUrl}
        className="absolute inset-0"
        fallback={
          variant === "chat" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/images/default-avatar.svg"
              alt=""
              className="absolute inset-0 m-auto h-5/6 w-5/6 object-contain"
            />
          ) : (
            <ProfileFillIcon
              aria-hidden
              className={cn("absolute inset-0 m-auto size-1/2", iconClassName)}
            />
          )
        }
      />
    </span>
  );
}
