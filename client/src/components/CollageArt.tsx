"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface CollageArtProps {
  seed?: string;
  variant?: "shot" | "service" | "square" | "marquee";
  className?: string;
}

/**
 * Pure Zapier Orange (#ff4f00) + Coffee Ink (#201515 / #36342e) + Warm Cream (#fffefb / #f8f4f0 / #c5c0b1)
 * geometric workflow artwork — no second chromatic accent.
 */
const ZAPIER_THEMES = [
  { bg: "#f8f4f0", a: "#ff4f00", b: "#201515", c: "#c5c0b1", d: "#fffefb" },
  { bg: "#fffefb", a: "#ff4f00", b: "#2f2a26", c: "#f8f4f0", d: "#201515" },
  { bg: "#f8f4f0", a: "#ff4f00", b: "#36342e", c: "#fffefb", d: "#201515" },
  { bg: "#fffefb", a: "#ff4f00", b: "#201515", c: "#c5c0b1", d: "#f8f4f0" },
];

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

export default function CollageArt({
  seed = "novyra",
  variant = "shot",
  className,
}: CollageArtProps) {
  const hash = hashSeed(seed);
  const theme = ZAPIER_THEMES[hash % ZAPIER_THEMES.length];
  const layout = hash % 4;

  const radiusClass = "rounded-[12px]";
  const aspectClass = variant === "square" ? "aspect-square" : "aspect-[4/3]";

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden bg-[#f8f4f0]",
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
            <rect x="28" y="28" width="212" height="156" rx="12" fill="#fffefb" stroke="#c5c0b1" strokeWidth="1.5" />
            <rect x="44" y="48" width="84" height="12" rx="6" fill={theme.a} />
            <rect x="44" y="72" width="160" height="8" rx="4" fill="#c5c0b1" />
            <rect x="44" y="90" width="132" height="8" rx="4" fill="#f8f4f0" />
            <circle cx="300" cy="116" r="54" fill={theme.a} />
            <rect x="190" y="156" width="174" height="112" rx="12" fill={theme.b} />
            <circle cx="232" cy="212" r="22" fill="#f8f4f0" />
            <rect x="270" y="200" width="72" height="10" rx="5" fill="#fffefb" />
            <rect x="270" y="218" width="48" height="8" rx="4" fill="#939084" />
          </>
        )}

        {layout === 1 && (
          <>
            <circle cx="110" cy="150" r="84" fill="#f8f4f0" stroke="#c5c0b1" strokeWidth="1.5" />
            <rect x="150" y="42" width="214" height="216" rx="12" fill="#fffefb" stroke="#201515" strokeWidth="1.5" />
            <rect x="172" y="68" width="170" height="92" rx="10" fill={theme.b} />
            <circle cx="257" cy="114" r="24" fill={theme.a} />
            <rect x="172" y="178" width="118" height="12" rx="6" fill={theme.b} />
            <rect x="172" y="202" width="166" height="8" rx="4" fill="#c5c0b1" />
            <rect x="172" y="220" width="96" height="20" rx="8" fill={theme.a} />
          </>
        )}

        {layout === 2 && (
          <>
            <rect x="34" y="34" width="332" height="232" rx="12" fill="#fffefb" stroke="#c5c0b1" strokeWidth="1.5" />
            <rect x="54" y="54" width="140" height="192" rx="10" fill={theme.b} />
            <circle cx="124" cy="126" r="36" fill={theme.a} />
            <rect x="84" y="182" width="80" height="10" rx="5" fill="#f8f4f0" />
            <rect x="214" y="64" width="132" height="54" rx="10" fill="#f8f4f0" stroke="#c5c0b1" strokeWidth="1" />
            <rect x="214" y="134" width="132" height="54" rx="10" fill="#f8f4f0" stroke="#c5c0b1" strokeWidth="1" />
            <rect x="214" y="204" width="92" height="28" rx="10" fill={theme.a} />
          </>
        )}

        {layout === 3 && (
          <>
            <polygon points="0,300 220,30 400,300" fill="#f8f4f0" />
            <rect x="56" y="48" width="288" height="204" rx="12" fill="#fffefb" stroke="#201515" strokeWidth="1.5" />
            <circle cx="120" cy="116" r="32" fill={theme.a} />
            <rect x="174" y="96" width="138" height="14" rx="7" fill={theme.b} />
            <rect x="174" y="120" width="102" height="10" rx="5" fill="#939084" />
            <rect x="86" y="176" width="228" height="46" rx="10" fill={theme.b} />
            <circle cx="114" cy="199" r="9" fill={theme.a} />
            <rect x="136" y="194" width="120" height="10" rx="5" fill="#fffefb" />
          </>
        )}
      </svg>
    </div>
  );
}
