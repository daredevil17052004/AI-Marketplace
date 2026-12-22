"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface CollageArtProps {
  seed?: string;
  variant?: "shot" | "service" | "square" | "marquee";
  className?: string;
}

const SHOT_THEMES = [
  { bg: "#fdedf3", a: "#ea4c89", b: "#0d0c22", c: "#f9ccdd", d: "#ffffff" },
  { bg: "#eef2ff", a: "#4f46e5", b: "#0d0c22", c: "#c7d2fe", d: "#ea4c89" },
  { bg: "#ecfdf5", a: "#10b981", b: "#060318", c: "#a7f3d0", d: "#3a3546" },
  { bg: "#fff7ed", a: "#f97316", b: "#0d0c22", c: "#fed7aa", d: "#ea4c89" },
  { bg: "#faf5ff", a: "#9333ea", b: "#0d0c22", c: "#e9d5ff", d: "#f9ccdd" },
];

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * Gallery-first 4:3 shot thumbnail rendered over a #ecebf0 (surface-muted)
 * placeholder with borderless rounded corners (12px for shots, 8px for services/marquee).
 */
export default function CollageArt({
  seed = "novyra",
  variant = "shot",
  className,
}: CollageArtProps) {
  const hash = hashSeed(seed);
  const theme = SHOT_THEMES[hash % SHOT_THEMES.length];
  const layout = hash % 4;

  const radiusClass =
    variant === "service" || variant === "marquee"
      ? "rounded-[8px]"
      : "rounded-[12px]";

  const aspectClass = variant === "square" ? "aspect-square" : "aspect-[4/3]";

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden bg-[#ecebf0]",
        aspectClass,
        radiusClass,
        className
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        <rect width="400" height="300" fill={theme.bg} />

        {layout === 0 && (
          <>
            <rect x="28" y="28" width="212" height="156" rx="14" fill={theme.d} />
            <rect x="44" y="48" width="84" height="12" rx="6" fill={theme.a} />
            <rect x="44" y="72" width="160" height="8" rx="4" fill="#ecebf0" />
            <rect x="44" y="90" width="132" height="8" rx="4" fill="#ecebf0" />
            <circle cx="300" cy="116" r="56" fill={theme.a} />
            <rect x="190" y="156" width="174" height="112" rx="14" fill={theme.b} />
            <circle cx="232" cy="212" r="24" fill={theme.c} />
            <rect x="270" y="200" width="72" height="10" rx="5" fill="#ffffff" />
            <rect x="270" y="218" width="48" height="8" rx="4" fill="#9e9ea7" />
          </>
        )}

        {layout === 1 && (
          <>
            <circle cx="110" cy="150" r="88" fill={theme.c} />
            <rect x="150" y="42" width="214" height="216" rx="16" fill="#ffffff" />
            <rect x="172" y="68" width="170" height="92" rx="10" fill={theme.b} />
            <circle cx="257" cy="114" r="26" fill={theme.a} />
            <rect x="172" y="178" width="118" height="12" rx="6" fill={theme.b} />
            <rect x="172" y="202" width="166" height="8" rx="4" fill="#ecebf0" />
            <rect x="172" y="220" width="96" height="18" rx="9" fill={theme.a} />
          </>
        )}

        {layout === 2 && (
          <>
            <rect x="34" y="34" width="332" height="232" rx="16" fill="#ffffff" />
            <rect x="54" y="54" width="140" height="192" rx="10" fill={theme.b} />
            <circle cx="124" cy="126" r="38" fill={theme.a} />
            <rect x="84" y="182" width="80" height="10" rx="5" fill={theme.c} />
            <rect x="214" y="64" width="132" height="54" rx="10" fill={theme.c} />
            <rect x="214" y="134" width="132" height="54" rx="10" fill="#f3f3f6" />
            <rect x="214" y="204" width="84" height="28" rx="14" fill={theme.a} />
          </>
        )}

        {layout === 3 && (
          <>
            <polygon points="0,300 220,30 400,300" fill={theme.c} opacity="0.8" />
            <rect x="56" y="48" width="288" height="204" rx="16" fill="#ffffff" />
            <circle cx="120" cy="116" r="34" fill={theme.a} />
            <rect x="174" y="96" width="138" height="14" rx="7" fill={theme.b} />
            <rect x="174" y="120" width="102" height="10" rx="5" fill="#9e9ea7" />
            <rect x="86" y="176" width="228" height="46" rx="12" fill={theme.b} />
            <circle cx="114" cy="199" r="10" fill={theme.a} />
            <rect x="136" y="194" width="120" height="10" rx="5" fill="#ffffff" />
          </>
        )}
      </svg>
    </div>
  );
}
