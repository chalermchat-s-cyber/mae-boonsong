"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * shadcn-compatible Avatar (same Avatar/AvatarImage/AvatarFallback API) built on
 * a plain <img> instead of Radix — the unified radix-ui package's Avatar.Image
 * never leaves its "loading" state here, which left every avatar stuck on the
 * fallback. The fallback renders underneath; the image lays on top and unmounts
 * itself on error, revealing the fallback — same observable behaviour.
 */

function Avatar({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="avatar"
      className={cn(
        "relative flex size-9 shrink-0 overflow-hidden rounded-full",
        className,
      )}
      {...props}
    />
  );
}

function AvatarImage({
  className,
  src,
  alt = "",
  ...props
}: React.ComponentProps<"img">) {
  const [errored, setErrored] = React.useState(false);
  if (!src || errored) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      data-slot="avatar-image"
      src={src}
      alt={alt}
      onError={() => setErrored(true)}
      className={cn(
        "absolute inset-0 z-1 aspect-square size-full object-cover",
        className,
      )}
      {...props}
    />
  );
}

function AvatarFallback({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="avatar-fallback"
      className={cn(
        "bg-muted text-muted-foreground flex size-full items-center justify-center rounded-full text-sm font-medium",
        className,
      )}
      {...props}
    />
  );
}

export { Avatar, AvatarImage, AvatarFallback };
