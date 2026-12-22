"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface CardSpotlightProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  radius?: number;
  color?: string;
}

export default function CardSpotlight({
  children,
  className,
  ...props
}: CardSpotlightProps) {
  return (
    <div
      className={cn(
        "story-card border border-[#e7e7e9] bg-[#ffffff]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
