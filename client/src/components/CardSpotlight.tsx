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
        "rounded-[12px] border border-[#c5c0b1] bg-[#f8f4f0]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
