// Round avatars: user photo or initials, and the three AI mascots (Bizzy, Byte, Reel).
import Image from "next/image";
import * as React from "react";
import { getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";

type AvatarProps = {
  src?: string | null;
  name?: string | null;
  size?: number;
  className?: string;
  // Square tile instead of a circle (project icon tiles use radius 8)
  shape?: "circle" | "square";
};

export function Avatar({ src, name, size = 32, className, shape = "circle" }: AvatarProps) {
  const radius = shape === "circle" ? "rounded-full" : "rounded-[8px]";
  if (src) {
    return (
      <Image
        src={src}
        alt={name ?? ""}
        width={size}
        height={size}
        className={cn("shrink-0 object-cover", radius, className)}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-label={name ?? undefined}
      className={cn(
        "inline-flex shrink-0 items-center justify-center bg-ab-ring font-semibold text-ab-ink",
        radius,
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.38)) }}
    >
      {getInitials(name ?? "U")}
    </span>
  );
}

export type Mascot = "bizzy" | "byte" | "reel";

export const MASCOT_SRC: Record<Mascot, string> = {
  bizzy: "/images/mascots/bizzy.webp",
  byte: "/images/mascots/byte.webp",
  reel: "/images/mascots/reel.webp",
};

const MASCOT_NAMES: Record<Mascot, string> = { bizzy: "Bizzy", byte: "Byte", reel: "Reel" };

// Mascot face cropped to a circle on the dark background (chat avatar 20, panel header 32, hero 140).
export function MascotAvatar({
  mascot,
  size = 32,
  className,
  priority,
}: {
  mascot: Mascot;
  size?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={MASCOT_SRC[mascot]}
      alt={MASCOT_NAMES[mascot]}
      width={size}
      height={size}
      priority={priority}
      className={cn("shrink-0 rounded-full", className)}
      style={{ width: size, height: size }}
    />
  );
}

// Default user avatar used by the sidebar user card when the account has no photo.
export const DEFAULT_AVATAR_SRC = "/images/brand/default-avatar.webp";
