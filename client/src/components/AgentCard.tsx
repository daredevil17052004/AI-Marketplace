"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Zap, ArrowUpRight } from "lucide-react";
import CollageArt from "@/components/CollageArt";

export interface AgentCardProps {
  id: string;
  name: string;
  description: string;
  creditCost: number;
  category?: string;
}

export default function AgentCard({
  id,
  name,
  description,
  creditCost,
  category,
}: AgentCardProps) {
  const router = useRouter();
  const isProPlus = creditCost >= 3;

  return (
    <article
      onClick={() => router.push(`/agents/${id}`)}
      className="group cursor-pointer flex flex-col gap-3"
    >
      {/* 4:3 Thumbnail with rounded-md (12px) on warm cream-soft */}
      <div className="relative rounded-[12px] overflow-hidden bg-[#f8f4f0] border border-[#c5c0b1] group-hover:border-[#201515] transition-colors">
        <CollageArt seed={`${id}-${name}`} variant="shot" />

        {/* Subtle warm espresso scrim on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#201515]/80 via-[#201515]/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end justify-between p-4 gap-3">
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-[#fffefb] truncate">{name}</p>
            <p className="text-[12px] text-[#f8f4f0]/85 truncate">{description}</p>
          </div>
          <button
            id={`run-agent-${id}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/agents/${id}`);
            }}
            className="w-9 h-9 rounded-[12px] bg-[#ff4f00] text-[#fffefb] flex items-center justify-center shrink-0 hover:bg-[#d24304] transition-colors cursor-pointer"
            aria-label={`Run ${name}`}
          >
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Single-line metadata row */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-full bg-[#201515] text-[#fffefb] text-[11px] font-bold flex items-center justify-center shrink-0">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <span className="text-[15px] font-semibold leading-[20px] text-[#201515] truncate group-hover:text-[#ff4f00] transition-colors">
            {name}
          </span>
          <span className={isProPlus ? "badge-pro-plus shrink-0" : "badge-pro shrink-0"}>
            {isProPlus ? "PRO+" : "PRO"}
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-[13px] font-medium text-[#605d52] shrink-0">
          {category && (
            <span className="hidden xl:inline text-[12px] text-[#939084] truncate max-w-[80px]">
              {category}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-[#201515] font-semibold">
            <Zap className="w-3.5 h-3.5 text-[#ff4f00] fill-[#ff4f00]" />
            {creditCost} cr
          </span>
        </div>
      </div>
    </article>
  );
}
