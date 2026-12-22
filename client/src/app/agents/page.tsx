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
    <div className="bg-[#fffefb] text-[#201515] flex-1">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[40px] py-10 space-y-7">
        {/* Page Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="eyebrow-uppercase text-[#ff4f00] block">Agent Catalog</span>
            <h1 className="font-display text-[32px] font-medium leading-[36px] text-[#201515]">
              Explore AI Agents
            </h1>
            <p className="text-[16px] text-[#605d52]">
              Browse production-ready agents with dynamic input schemas and deterministic credit pricing.
            </p>
          </div>

          <div className="relative w-full md:w-[340px]">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search agents, capabilities, tags..."
              className="w-full h-[46px] bg-[#f8f4f0] border border-[#201515] rounded-[6px] pl-4 pr-12 text-[15px] text-[#201515] placeholder-[#939084] outline-none focus:bg-[#fffefb] focus:border-[#ff4f00] transition-all"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-2 w-7 h-7 rounded-[6px] bg-[#fffefb] border border-[#c5c0b1] text-[#605d52] hover:text-[#201515] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="w-8 h-8 rounded-[6px] bg-[#ff4f00] text-[#fffefb] inline-flex items-center justify-center absolute right-2 top-1.5">
                <Search className="w-4 h-4" />
              </span>
            )}
          </div>
        </div>

        {/* Filter Bar */}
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

          <div className="flex items-center gap-3">
            <span className="text-[13px] text-[#605d52]">
              {filteredAgents.length} {filteredAgents.length === 1 ? "agent" : "agents"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={quickRunOnly}
              onClick={() => setQuickRunOnly((v) => !v)}
              className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#201515] cursor-pointer"
            >
              <span
                className={`w-[34px] h-[20px] rounded-full p-[2px] transition-colors inline-flex items-center ${
                  quickRunOnly ? "bg-[#ff4f00] justify-end" : "bg-[#c5c0b1] justify-start"
                }`}
              >
                <span className="w-[16px] h-[16px] rounded-full bg-[#fffefb] block" />
              </span>
              <Zap className={`w-3.5 h-3.5 ${quickRunOnly ? "text-[#ff4f00]" : "text-[#605d52]"}`} />
              <span>Quick Run (≤ 5 cr)</span>
            </button>
          </div>
        </div>

        {/* Dense 4-Across Gallery Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="space-y-3">
                <div className="aspect-[4/3] w-full rounded-[12px] bg-[#f8f4f0] border border-[#c5c0b1] animate-pulse" />
                <div className="flex items-center justify-between">
                  <div className="h-4 w-36 rounded bg-[#f8f4f0] animate-pulse" />
                  <div className="h-4 w-12 rounded bg-[#f8f4f0] animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredAgents.length === 0 ? (
          <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-12 text-center space-y-4 max-w-lg mx-auto my-8">
            <h3 className="text-[20px] font-bold text-[#201515]">No matching agents found</h3>
            <p className="text-[15px] text-[#605d52]">
              No agents matched your current search or category filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSelectedCategory("All");
                setQuickRunOnly(false);
              }}
              className="btn-primary"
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
        <div className="bg-[#fffefb] flex-1 max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[40px] py-10">
          <div className="h-7 w-48 rounded bg-[#f8f4f0] animate-pulse mb-8" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="aspect-[4/3] rounded-[12px] bg-[#f8f4f0] animate-pulse" />
            ))}
          </div>
        </div>
      }
    >
      <AgentsDirectoryContent />
    </Suspense>
  );
}
