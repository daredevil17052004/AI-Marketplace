"use client";

import React from "react";

/**
 * Intentionally quiet ivory paper canvas — no glowing beams or drop shadows.
 */
export default function BackgroundBeams({ className }: { className?: string }) {
  return <div className={className} aria-hidden="true" />;
}
