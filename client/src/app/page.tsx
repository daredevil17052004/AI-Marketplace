"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Pause,
  Play,
  Search,
  Sparkles,
  Users,
  Layers,
  ShieldCheck,
  Zap,
  X,
  ArrowRight,
  Cpu,
} from "lucide-react";
import AgentCard from "@/components/AgentCard";
import { fetchAgents, Agent } from "@/lib/api";

const ROTATING_DISCIPLINES = [
  "code review",
  "editorial copy",
  "data synthesis",
  "API testing",
];

const HERO_BULLETS = [
  "Discover specialized AI agents ready to run in one click",
  "Pay transparently with append-only credit metering",
  "Track every BullMQ execution live via WebSocket telemetry",
];

const POPULAR_KEYWORDS = [
  "code review",
  "summarizer",
  "editorial",
  "sql",
  "seo",
  "json",
];

const STATS = [
  { value: "100%", label: "AUDITABLE", note: "Append-only credit ledger" },
  { value: "<2s", label: "DISPATCH", note: "Redis BullMQ queue routing" },
  { value: "24/7", label: "WORKERS", note: "Persistent background runs" },
];

const VALUES = [
  {
    icon: ShieldCheck,
    title: "#Predictable Metering",
    body: "Every agent declares its exact credit cost upfront before you submit a job. Cancelled or failed executions never leave phantom charges.",
  },
  {
    icon: Cpu,
    title: "#Structured Execution",
    body: "Dynamic schema-validated forms feed directly into BullMQ workers and stream state updates back to your browser in real time.",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "Schema-validated inputs and live WebSocket run logs turned ad-hoc prompt scripts into something our whole engineering team trusts daily.",
    name: "Sarah Chen",
    role: "AI Operations Lead",
    initials: "SC",
  },
  {
    quote:
      "Having transparent per-run credit costs alongside instant job re-runs cut our document synthesis turnaround from hours to seconds.",
    name: "Alex Rivera",
    role: "Principal Data Engineer",
    initials: "AR",
  },
  {
    quote:
      "Clean output rendering and saved input presets make reviewing automated drafts effortless across every sprint.",
    name: "Elena Rostova",
    role: "ML Workflow Specialist",
    initials: "ER",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [showBanner, setShowBanner] = useState(true);
  const [audienceMode, setAudienceMode] = useState<"hire" | "build">("hire");
  const [disciplineIdx, setDisciplineIdx] = useState(0);
  const [searchScope, setSearchScope] = useState<"agents" | "capabilities" | "workflows">("agents");
  const [searchQuery, setSearchQuery] = useState("");
  const [heroPaused, setHeroPaused] = useState(false);
  const [heroSlide, setHeroSlide] = useState(0);

  useEffect(() => {
    fetchAgents()
      .then((list) => setAgents(list))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setDisciplineIdx((prev) => (prev + 1) % ROTATING_DISCIPLINES.length);
    }, 2800);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (heroPaused) return;
    const id = setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % 3);
    }, 3400);
    return () => clearInterval(id);
  }, [heroPaused]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/agents?q=${encodeURIComponent(q)}` : "/agents");
  };

  const heroPreviewSlides = [
    {
      title: "Code Reviewer Pro",
      author: "Novyra Core",
      badge: "PRO+",
      credits: 10,
      accent: "#ea4c89",
      chip: "TypeScript AST",
      previewLines: [
        "Analyzing 142 lines across auth middleware...",
        "Found 1 missing edge-case guard on token expiry",
        "Patch diff verified — 0 lint or type regressions",
      ],
    },
    {
      title: "Executive Summarizer",
      author: "Editorial Lab",
      badge: "PRO",
      credits: 5,
      accent: "#7b7194",
      chip: "Research Brief",
      previewLines: [
        "Distilling 28-page quarterly architecture memo...",
        "Extracted 4 action items & 3 latency benchmarks",
        "Formatted executive summary ready for export",
      ],
    },
    {
      title: "SQL Schema Architect",
      author: "Data Guild",
      badge: "PRO+",
      credits: 12,
      accent: "#3a3546",
      chip: "PostgreSQL",
      previewLines: [
        "Generating normalized Drizzle & Postgres tables...",
        "Added composite index on (user_id, created_at)",
        "Migration script validated with zero lock risk",
      ],
    },
  ];

  const activeSlide = heroPreviewSlides[heroSlide];

  return (
    <div className="bg-[#ffffff] text-[#0d0c22] flex-1">
      {/* 1. Dismissible Promo Banner */}
      {showBanner && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-[72px] pt-4">
          <div className="relative bg-[#fcf3fb] border border-[#f9ccdd] rounded-full min-h-[62px] px-4 sm:px-6 py-2.5 flex items-center justify-center gap-3 flex-wrap">
            <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-[#ea4c89] text-white text-[10px] font-extrabold uppercase tracking-wide">
              NEW
            </span>
            <p className="text-[13px] sm:text-[14px] font-medium leading-[19.6px] text-[#0d0c22] text-center">
              Run production-grade Gemini specialists with live BullMQ WebSocket telemetry.
            </p>
            <Link href="/agents" className="btn-outline-sm shrink-0">
              Get Started
            </Link>
            <button
              type="button"
              onClick={() => setShowBanner(false)}
              aria-label="Dismiss announcement"
              className="sm:absolute sm:right-5 w-7 h-7 rounded-full inline-flex items-center justify-center text-[#6e6d7a] hover:text-[#0d0c22] hover:bg-[#fdedf3] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 2. Dribbble Hero Section */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] pt-10 sm:pt-14 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Column */}
          <div className="lg:col-span-6 space-y-6">
            {/* Two-way Audience Toggle Tray (44px #faf9fb pill) */}
            <div className="inline-flex items-center bg-[#faf9fb] p-[3px] rounded-full h-[44px]">
              <button
                type="button"
                onClick={() => setAudienceMode("hire")}
                className={`h-[38px] px-3.5 rounded-full text-[11px] font-bold tracking-[0.5px] uppercase transition-all cursor-pointer ${
                  audienceMode === "hire"
                    ? "bg-[#ffffff] text-[#3a3546] border border-[#d8d6d5]"
                    : "text-[#766d8f] hover:text-[#0d0c22]"
                }`}
              >
                Hire Agents
              </button>
              <button
                type="button"
                onClick={() => setAudienceMode("build")}
                className={`h-[38px] px-3.5 rounded-full text-[11px] font-bold tracking-[0.5px] uppercase transition-all cursor-pointer ${
                  audienceMode === "build"
                    ? "bg-[#ffffff] text-[#3a3546] border border-[#d8d6d5]"
                    : "text-[#766d8f] hover:text-[#0d0c22]"
                }`}
              >
                Build Workflows
              </button>
            </div>

            {/* Single Display Headline (52px 600) */}
            <h1 className="text-[36px] sm:text-[52px] font-semibold leading-[1.15] sm:leading-[62.4px] tracking-normal text-[#0d0c22]">
              {audienceMode === "hire"
                ? "Work with the world's best in "
                : "Automate your sharpest tasks in "}
              <span className="text-[#ea4c89] inline-block">
                {ROTATING_DISCIPLINES[disciplineIdx]}
              </span>
            </h1>

            {/* Pink Check-Bullet List */}
            <ul className="space-y-3">
              {HERO_BULLETS.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-center gap-3 text-[16px] font-normal leading-[21px] text-[#0d0c22]"
                >
                  <span className="w-[23px] h-[21px] rounded-full bg-[#fdedf3] text-[#ea4c89] inline-flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                  </span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            {/* Primary Near-Black Ink Pill CTA */}
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link href={audienceMode === "hire" ? "/agents" : "/credits"} className="btn-primary">
                {audienceMode === "hire" ? "Start Your Agent Run" : "Get Workspace Credits"}
              </Link>
              <Link
                href="/jobs"
                className="text-[14px] font-semibold text-[#060318] hover:text-[#ea4c89] transition-colors inline-flex items-center gap-1.5"
              >
                View run history <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Right Hero Media Frame (614 x 430 #f3f3f6 rounded-24px) */}
          <div className="lg:col-span-6">
            <div className="relative bg-[#f3f3f6] rounded-[24px] p-6 sm:p-8 min-h-[340px] sm:min-h-[410px] flex flex-col justify-between overflow-hidden">
              {/* Top Bar inside frame */}
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 bg-[#ffffff] px-3.5 py-1.5 rounded-full text-[12px] font-semibold text-[#0d0c22]">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: activeSlide.accent }}
                  />
                  <span>{activeSlide.chip}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setHeroPaused((p) => !p)}
                  aria-label={heroPaused ? "Resume preview" : "Pause preview"}
                  className="w-9 h-9 rounded-full bg-[#ffffff] text-[#0d0c22] inline-flex items-center justify-center hover:bg-[#faf9fb] transition-colors cursor-pointer"
                >
                  {heroPaused ? (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {/* Center Interactive Telemetry Surface */}
              <div className="my-6 bg-[#ffffff] rounded-[16px] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[16px] font-bold text-[#0d0c22]">
                        {activeSlide.title}
                      </span>
                      <span className={activeSlide.badge === "PRO+" ? "badge-pro-plus" : "badge-pro"}>
                        {activeSlide.badge}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#6e6d7a] mt-0.5">
                      Async BullMQ worker • Live stream connected
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#faf9fb] border border-[#e7e7e9] text-[12px] font-semibold text-[#3a3546]">
                    {activeSlide.credits} cr
                  </span>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-[#e7e7e9]">
                  {activeSlide.previewLines.map((line, idx) => (
                    <div key={line} className="flex items-center gap-2.5 text-[13px] text-[#524b63]">
                      <span
                        className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] font-bold shrink-0"
                        style={{
                          backgroundColor: idx === 2 ? "#fdedf3" : "#ecebf0",
                          color: idx === 2 ? "#ea4c89" : "#3a3546",
                        }}
                      >
                        {idx + 1}
                      </span>
                      <span className={idx === 2 ? "font-semibold text-[#0d0c22]" : ""}>{line}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Controls + Level-4 Author Capsule */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  {heroPreviewSlides.map((slide, idx) => (
                    <button
                      key={slide.title}
                      type="button"
                      onClick={() => setHeroSlide(idx)}
                      aria-label={`View ${slide.title}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === heroSlide ? "w-6 bg-[#0d0c22]" : "w-2 bg-[#dbdade]"
                      }`}
                    />
                  ))}
                </div>

                <div className="inline-flex items-center gap-2 bg-[#ffffff] rounded-full px-3.5 py-1.5 shadow-[0px_3px_6px_rgba(0,0,0,0.14)]">
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                    style={{ backgroundColor: activeSlide.accent }}
                  >
                    {activeSlide.author.slice(0, 1)}
                  </div>
                  <span className="text-[12px] font-semibold text-[#0d0c22]">
                    {activeSlide.author}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Full-Width Search Well + Scope Tabs + Keyword Chips */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] pb-10">
        <div className="max-w-[820px] mx-auto space-y-5">
          {/* Search Scope Tabs (40px) */}
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setSearchScope("agents")}
              className={searchScope === "agents" ? "search-tab-active" : "search-tab-inactive"}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Agents
            </button>
            <button
              type="button"
              onClick={() => setSearchScope("capabilities")}
              className={
                searchScope === "capabilities" ? "search-tab-active" : "search-tab-inactive"
              }
            >
              <Users className="w-3.5 h-3.5" />
              Capabilities
            </button>
            <button
              type="button"
              onClick={() => setSearchScope("workflows")}
              className={searchScope === "workflows" ? "search-tab-active" : "search-tab-inactive"}
            >
              <Layers className="w-3.5 h-3.5" />
              Workflows
            </button>
          </div>

          {/* 56px Search Well (#f3f3f6 rounded-full + 40px pink #ea4c89 submit) */}
          <form onSubmit={handleHeroSearch} className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${searchScope} — e.g. code review, SQL, research brief...`}
              className="w-full h-[56px] bg-[#f3f3f6] rounded-full pl-6 pr-16 text-[14px] leading-[28px] text-[#060318] placeholder-[#6e6d7a] outline-none focus:bg-[#ffffff] focus:ring-2 focus:ring-[#ea4c89]/20 transition-all"
            />
            <button type="submit" aria-label="Search agents" className="btn-search absolute right-2 top-2">
              <Search className="w-4 h-4" />
            </button>
          </form>

          {/* Popular Keyword Chips */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-[12px] font-medium text-[#6e6d7a] mr-1">Popular:</span>
            {POPULAR_KEYWORDS.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => router.push(`/agents?q=${encodeURIComponent(kw)}`)}
                className="chip-keyword"
              >
                {kw}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Dense Four-Column Agent Shot Gallery */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-8">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-[20px] font-bold text-[#0d0c22]">Featured Specialists</h2>
            <p className="text-[14px] text-[#6e6d7a] mt-0.5">
              Hover any card to inspect specs or launch directly into the form runner.
            </p>
          </div>
          <Link href="/agents" className="btn-outline-sm">
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {agents.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {agents.slice(0, 8).map((agent) => (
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
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="space-y-3">
                <div className="aspect-[4/3] w-full rounded-[12px] bg-[#ecebf0] animate-pulse" />
                <div className="flex items-center justify-between">
                  <div className="h-4 w-32 rounded bg-[#f3f3f6] animate-pulse" />
                  <div className="h-4 w-12 rounded bg-[#f3f3f6] animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Continue CTA Pill */}
        <div className="pt-12 pb-4 flex items-center justify-center gap-4">
          <Link href="/agents" className="btn-continue">
            Browse all agents
          </Link>
          <Link href="/register" className="text-[13px] font-semibold text-[#6e6d7a] hover:text-[#0d0c22]">
            or sign up for free credits
          </Link>
        </div>
      </section>

      {/* 5. Story / Platform Section (Expanded Mona Sans + Soft-Shadow White Cards) */}
      <section className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-[72px] py-20 space-y-16 border-t border-[#e7e7e9] mt-10">
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <h2 className="font-expanded text-[34px] sm:text-[48px] font-semibold leading-[1.2] text-[#000000]">
            Built for teams shipping real AI workflows
          </h2>
          <p className="text-[16px] sm:text-[20px] font-normal leading-[1.4] tracking-[0.2px] text-[#524b63]">
            Transparent ledger accounting, deterministic queuing, and schema-enforced agent inputs
            in one clean workspace.
          </p>
        </div>

        {/* 3-up Soft-Shadow Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STATS.map((s) => (
            <div key={s.label} className="story-card px-[26px] py-[42px] text-center space-y-3">
              <div className="font-expanded text-[48px] sm:text-[64px] font-semibold leading-none text-[#ea4c89]">
                {s.value}
              </div>
              <div className="font-expanded text-[16px] sm:text-[18px] font-bold tracking-[2px] text-[#060318]">
                {s.label}
              </div>
              <p className="text-[14px] text-[#6e6d7a]">{s.note}</p>
            </div>
          ))}
        </div>

        {/* 2-up Soft-Shadow Value Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {VALUES.map((v) => {
            const Icon = v.icon;
            return (
              <div key={v.title} className="story-card p-[26px] space-y-3">
                <div className="w-10 h-10 rounded-full bg-[#fdedf3] text-[#ea4c89] inline-flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-[20px] font-semibold leading-[1.2] text-[#060318]">
                  {v.title}
                </h3>
                <p className="text-[16px] leading-[22px] text-[#000000]">{v.body}</p>
              </div>
            );
          })}
        </div>

        {/* 3-up Soft-Shadow Testimonial Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="story-card p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <span className="text-[28px] font-bold leading-none text-[#ea4c89]">&ldquo;</span>
                <p className="text-[16px] leading-[22px] text-[#000000]">{t.quote}</p>
              </div>
              <div className="flex items-center gap-3.5 pt-2">
                <div className="w-[52px] h-[52px] rounded-full bg-[#fdedf3] text-[#ea4c89] font-bold text-[15px] flex items-center justify-center shrink-0">
                  {t.initials}
                </div>
                <div>
                  <div className="text-[15px] font-bold text-[#060318]">{t.name}</div>
                  <div className="text-[13px] text-[#98959f]">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Single Pale-Pink CTA Band (rounded-[32px] #fdedf3 + 56px #ea4c89 pill) */}
        <div className="bg-[#fdedf3] rounded-[32px] px-6 sm:px-12 py-14 sm:py-[72px] text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-[#f9ccdd] text-[#ea4c89] mx-auto flex items-center justify-center">
            <Zap className="w-7 h-7" />
          </div>
          <h2 className="font-expanded text-[32px] sm:text-[48px] font-semibold leading-[1.2] text-[#000000] max-w-2xl mx-auto">
            Ready to put specialist agents to work?
          </h2>
          <p className="text-[16px] text-[#524b63] max-w-xl mx-auto">
            Create an account, receive starter credits, and run your first structured AI job in under a minute.
          </p>
          <div className="pt-2">
            <Link href="/agents" className="btn-pink">
              Explore AI Agents
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
