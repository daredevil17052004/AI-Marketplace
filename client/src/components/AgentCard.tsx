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
      className="group cursor-pointer flex flex-col gap-2.5"
    >
      {/* Borderless, shadowless 4:3 Shot Thumbnail (12px corners) */}
      <div className="relative rounded-[12px] overflow-hidden bg-[#ecebf0]">
        <CollageArt seed={`${id}-${name}`} variant="shot" />

        {/* Subtle gallery hover scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d0c22]/75 via-[#0d0c22]/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end justify-between p-4 gap-3">
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-[#ffffff] truncate">{name}</p>
            <p className="text-[12px] text-[#ffffff]/80 truncate">{description}</p>
          </div>
          <button
            id={`run-agent-${id}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/agents/${id}`);
            }}
            className="w-9 h-9 rounded-full bg-[#ffffff] text-[#0d0c22] flex items-center justify-center shrink-0 hover:bg-[#ea4c89] hover:text-[#ffffff] transition-colors cursor-pointer"
            aria-label={`Run ${name}`}
          >
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Single-line metadata row: avatar + name + PRO/PRO+ badge + credit count */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-full bg-[#0d0c22] text-[#ffffff] text-[10px] font-bold flex items-center justify-center shrink-0">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <span className="text-[14px] font-medium leading-[17px] text-[#0d0c22] truncate group-hover:text-[#ea4c89] transition-colors">
            {name}
          </span>
          <span className={isProPlus ? "badge-pro-plus shrink-0" : "badge-pro shrink-0"}>
            {isProPlus ? "PRO+" : "PRO"}
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-[12px] font-medium text-[#98959f] shrink-0">
          {category && (
            <span className="hidden xl:inline text-[12px] text-[#98959f] truncate max-w-[80px]">
              {category}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-[#524b63]">
            <Zap className="w-3 h-3 text-[#ea4c89] fill-[#ea4c89]" />
            {creditCost} cr
          </span>
        </div>
      </div>
    </article>
  );
}
