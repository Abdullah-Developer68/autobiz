// Presentational SVG mascot for Byte matching the builder canvas screens.
import * as React from "react";
import { cn } from "@/lib/utils";

type ByteMascotProps = {
  size?: "sm" | "md" | "lg";
  className?: string;
};

const SIZE_CLASSES = {
  sm: "size-6",
  md: "size-9",
  lg: "size-28",
};

export function ByteMascot({ size = "md", className }: ByteMascotProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0 select-none", SIZE_CLASSES[size], className)}
    >
      <defs>
        <radialGradient id="byteHead" cx="38%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#E6E7EB" />
          <stop offset="100%" stopColor="#B8BCC4" />
        </radialGradient>
        <linearGradient id="byteSuit" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3B3D42" />
          <stop offset="100%" stopColor="#1B1C1F" />
        </linearGradient>
        <clipPath id="byteSphere">
          <circle cx="60" cy="60" r="56" />
        </clipPath>
      </defs>

      <g clipPath="url(#byteSphere)">
        <circle cx="60" cy="60" r="56" fill="url(#byteHead)" />
        {/* Suit jacket */}
        <path d="M4 58 L60 72 L116 58 L116 120 L4 120 Z" fill="url(#byteSuit)" />
        {/* Waistcoat */}
        <path d="M36 64 L60 76 L84 64 L78 120 L42 120 Z" fill="#52555C" />
        {/* White shirt collar */}
        <path d="M44 63 L60 88 L76 63 Z" fill="#F4F5F7" />
        {/* Jacket lapels */}
        <path d="M32 62 L52 94 L42 104 L22 72 Z" fill="#2A2C30" />
        <path d="M88 62 L68 94 L78 104 L98 72 Z" fill="#2A2C30" />
        {/* Signature red tie */}
        <path d="M56 68 L64 68 L62 76 L58 76 Z" fill="#B91C1C" />
        <path d="M58 75 L62 75 L65 104 L60 112 L55 104 Z" fill="#DC2626" />
        {/* Glossy dark eyes */}
        <ellipse cx="44" cy="40" rx="5.5" ry="7.5" fill="#18191C" />
        <ellipse cx="76" cy="40" rx="5.5" ry="7.5" fill="#18191C" />
        <circle cx="42" cy="37" r="1.8" fill="#FFFFFF" />
        <circle cx="74" cy="37" r="1.8" fill="#FFFFFF" />
      </g>
      <circle cx="60" cy="60" r="55.5" stroke="#333333" strokeOpacity="0.6" />
    </svg>
  );
}
