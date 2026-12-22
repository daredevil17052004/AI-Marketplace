"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, Zap, X } from "lucide-react";
import AgentCard from "@/components/AgentCard";
import { fetchAgents, Agent } from "@/lib/api";

function AgentsDirectoryContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialQuery);
  const [prevInitialQuery, setPrevInitialQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [sortBy, setSortBy] = useState<"popular" | "lowest" | "highest">("popular");
  const [quickRunOnly, setQuickRunOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(true);

  if (initialQuery !== prevInitialQuery) {
    setPrevInitialQuery(initialQuery);
    setSearch(initialQuery);
  }

  useEffect(() => {
    fetchAgents()
      .then((data) => setAgents(data))
      .catch((err) => console.error("Error loading agents:", err))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    agents.forEach((a) => {
      if (a.category) set.add(a.category);
    });
    return Array.from(set);
  }, [agents]);

  const filteredAgents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = agents.filter((agent) => {
      const matchesSearch =
        !q ||
        agent.name.toLowerCase().includes(q) ||
        agent.description.toLowerCase().includes(q) ||
        (agent.category && agent.category.toLowerCase().includes(q)) ||
        (agent.tags && agent.tags.some((t) => t.toLowerCase().includes(q)));

      const matchesCat = selectedCategory === "All" || agent.category === selectedCategory;
      const matchesQuick = !quickRunOnly || agent.creditCost <= 5;
      return matchesSearch && matchesCat && matchesQuick;
    });

    if (sortBy === "lowest") {
      return [...list].sort((a, b) => a.creditCost - b.creditCost);
    }
    if (sortBy === "highest") {
      return [...list].sort((a, b) => b.creditCost - a.creditCost);
    }
    return list;
  }, [agents, search, selectedCategory, sortBy, quickRunOnly]);

  return (
    <div className="bg-[#ffffff] text-[#0d0c22] flex-1">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[40px] py-10 space-y-7">
        {/* Page Heading (24px 700 Dribbble Services heading) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-[24px] font-bold leading-[29px] text-[#0d0c22]">
              Explore AI Agents
            </h1>
            <p className="text-[14px] text-[#6e6d7a]">
              Browse production-ready agents with dynamic input schemas and deterministic credit pricing.
            </p>
          </div>

          {/* Inline Search Well */}
          <div className="relative w-full md:w-[340px]">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search agents, capabilities, tags..."
              className="w-full h-[44px] bg-[#f3f3f6] rounded-full pl-5 pr-12 text-[14px] text-[#060318] placeholder-[#6e6d7a] outline-none focus:bg-[#ffffff] focus:ring-2 focus:ring-[#ea4c89]/20 transition-all"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-2 w-7 h-7 rounded-full bg-[#ffffff] text-[#6e6d7a] hover:text-[#0d0c22] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="w-7 h-7 rounded-full bg-[#ea4c89] text-white inline-flex items-center justify-center absolute right-2 top-2">
                <Search className="w-3.5 h-3.5" />
              </span>
            )}
          </div>
        </div>

        {/* Dribbble Services Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-2">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-label="Toggle filter chips"
              title="Toggle filter chips"
              className="btn-filter-icon"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "popular" | "lowest" | "highest")}
              aria-label="Sort agents"
              className="select-dropdown"
            >
              <option value="popular">Popular</option>
              <option value="lowest">Lowest Credits</option>
              <option value="highest">Highest Credits</option>
            </select>

            {showFilters && (
              <div className="flex flex-wrap items-center gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={
                      selectedCategory === cat ? "chip-keyword-active" : "chip-keyword-outline"
                    }
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Dribbble Quick Hire / Quick Run Toggle Switch (32x18px) */}
          <div className="flex items-center gap-3">
            <span className="text-[12px] text-[#6e6d7a]">
              {filteredAgents.length} {filteredAgents.length === 1 ? "agent" : "agents"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={quickRunOnly}
              onClick={() => setQuickRunOnly((v) => !v)}
              className="inline-flex items-center gap-2 text-[12px] font-medium text-[#060318] cursor-pointer"
            >
              <span
                className={`w-[32px] h-[18px] rounded-full p-[2px] transition-colors inline-flex items-center ${
                  quickRunOnly ? "bg-[#ea4c89] justify-end" : "bg-[#9e9ea7] justify-start"
                }`}
              >
                <span className="w-[14px] h-[14px] rounded-full bg-[#ffffff] block" />
              </span>
              <Zap className={`w-3.5 h-3.5 ${quickRunOnly ? "text-[#ea4c89]" : "text-[#6e6d7a]"}`} />
              <span>Quick Run (≤ 5 cr)</span>
            </button>
          </div>
        </div>

        {/* Dense 4-Across Gallery Shot Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="space-y-3">
                <div className="aspect-[4/3] w-full rounded-[12px] bg-[#ecebf0] animate-pulse" />
                <div className="flex items-center justify-between">
                  <div className="h-4 w-36 rounded bg-[#f3f3f6] animate-pulse" />
                  <div className="h-4 w-12 rounded bg-[#f3f3f6] animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredAgents.length === 0 ? (
          <div className="story-card border border-[#e7e7e9] p-12 text-center space-y-4 max-w-lg mx-auto my-8">
            <h3 className="text-[20px] font-bold text-[#0d0c22]">No matching agents found</h3>
            <p className="text-[14px] text-[#6e6d7a]">
              No agents matched your current search or category filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSelectedCategory("All");
                setQuickRunOnly(false);
              }}
              className="btn-continue"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {filteredAgents.map((agent) => (
              <AgentCard
                key={agent.id}
                id={agent.id}
                name={agent.name}
                description={agent.description}
                creditCost={agent.creditCost}
                category={agent.category}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AgentsPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-[#ffffff] flex-1 max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[40px] py-10">
          <div className="h-7 w-48 rounded bg-[#f3f3f6] animate-pulse mb-8" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="aspect-[4/3] rounded-[12px] bg-[#ecebf0] animate-pulse" />
            ))}
          </div>
        </div>
      }
    >
      <AgentsDirectoryContent />
    </Suspense>
  );
}
