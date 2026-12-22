"use client";

import React from "react";
import Link from "next/link";
import { Zap } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

export default function CreditChip({ className }: { className?: string }) {
  const { balance } = useAuth();

  return (
    <Link
      href="/credits"
      className={cn(
        "h-[36px] inline-flex items-center gap-1.5 px-3.5 rounded-full text-[13px] font-semibold bg-[#f8f4f0] border border-[#c5c0b1] text-[#201515] hover:border-[#201515] transition-colors",
        className
      )}
      title="View and manage credits"
    >
      <Zap className="w-3.5 h-3.5 text-[#ff4f00] fill-[#ff4f00]" />
      <span>{balance}</span>
      <span className="text-[#605d52] font-normal">credits</span>
    </Link>
  );
}
