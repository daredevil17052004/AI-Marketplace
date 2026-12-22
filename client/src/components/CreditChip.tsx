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
        "h-[33px] inline-flex items-center gap-1.5 px-3.5 rounded-full text-[12px] font-semibold bg-[#faf9fb] border border-[#e7e7e9] text-[#0d0c22] hover:border-[#d8d6d5] transition-colors",
        className
      )}
      title="View and manage credits"
    >
      <Zap className="w-3.5 h-3.5 text-[#ea4c89] fill-[#ea4c89]" />
      <span>{balance}</span>
      <span className="text-[#6e6d7a] font-normal">credits</span>
    </Link>
  );
}
