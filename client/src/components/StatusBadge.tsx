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

  const configs: Record<string, { label: string; bg: string; text: string; dot: string }> = {
    pending: {
      label: "PENDING",
      bg: "bg-[#ecebf0]",
      text: "text-[#524b63]",
      dot: "bg-[#9e9ea7]",
    },
    processing: {
      label: "RUNNING",
      bg: "bg-[#fdedf3]",
      text: "text-[#ea4c89]",
      dot: "bg-[#ea4c89] animate-pulse",
    },
    completed: {
      label: "DONE",
      bg: "bg-[#3a3546]",
      text: "text-[#ffffff]",
      dot: "bg-[#ffffff]",
    },
    failed: {
      label: "FAILED",
      bg: "bg-[#fdedf3]",
      text: "text-[#0d0c22]",
      dot: "bg-[#ea4c89]",
    },
  };

  const current = configs[norm] || configs.pending;

  return (
    <span
      className={cn(
        "h-[22px] inline-flex items-center gap-1.5 px-2 rounded-[4px] text-[10px] font-extrabold uppercase tracking-[0.04em]",
        current.bg,
        current.text,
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
