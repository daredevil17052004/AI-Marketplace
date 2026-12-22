"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: "pending" | "processing" | "completed" | "failed" | string;
  className?: string;
  showIcon?: boolean;
}

export default function StatusBadge({ status, className, showIcon = true }: StatusBadgeProps) {
  const norm = (status || "pending").toLowerCase();

  const configs: Record<string, { label: string; bg: string; text: string; dot: string; border?: string }> = {
    pending: {
      label: "PENDING",
      bg: "bg-[#f8f4f0]",
      text: "text-[#605d52]",
      dot: "bg-[#939084]",
      border: "border border-[#c5c0b1]",
    },
    processing: {
      label: "RUNNING",
      bg: "bg-[#ff4f00]/10",
      text: "text-[#ff4f00]",
      dot: "bg-[#ff4f00] animate-pulse",
      border: "border border-[#ff4f00]/40",
    },
    completed: {
      label: "DONE",
      bg: "bg-[#201515]",
      text: "text-[#fffefb]",
      dot: "bg-[#fffefb]",
    },
    failed: {
      label: "FAILED",
      bg: "bg-[#ff4f00]",
      text: "text-[#fffefb]",
      dot: "bg-[#fffefb]",
    },
  };

  const current = configs[norm] || configs.pending;

  return (
    <span
      className={cn(
        "h-[24px] inline-flex items-center gap-1.5 px-2.5 rounded-full text-[11px] font-bold uppercase tracking-[0.04em]",
        current.bg,
        current.text,
        current.border,
        className
      )}
    >
      {showIcon && (
        <span className={cn("inline-block rounded-full h-1.5 w-1.5", current.dot)} />
      )}
      <span>{current.label}</span>
    </span>
  );
}
