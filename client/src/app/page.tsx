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
    title: "Predictable Metering",
    body: "Every agent declares its exact credit cost upfront before you submit a job. Cancelled or failed executions never leave phantom charges.",
  },
  {
    icon: Cpu,
    title: "Structured Execution",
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
    <div className="bg-[#fffefb] text-[#201515] flex-1">
      {/* 1. Dismissible Warm Cream Promo Banner */}
      {showBanner && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-[72px] pt-5">
          <div className="relative bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] min-h-[58px] px-4 sm:px-6 py-2.5 flex items-center justify-center gap-3 flex-wrap">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#ff4f00] text-[#fffefb] text-[11px] font-bold uppercase tracking-wider">
              NEW
            </span>
            <p className="text-[14px] font-medium leading-[21px] text-[#201515] text-center">
              Run production-grade Gemini specialists with live BullMQ WebSocket telemetry.
            </p>
            <Link href="/agents" className="btn-outline-sm shrink-0">
              Get Started
            </Link>
            <button
              type="button"
              onClick={() => setShowBanner(false)}
              aria-label="Dismiss announcement"
              className="sm:absolute sm:right-4 w-7 h-7 rounded-[6px] inline-flex items-center justify-center text-[#605d52] hover:text-[#201515] hover:bg-[#fffefb] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. Zapier Hero Band (Warm Cream #fffefb + Degular Display 56px 500 + Orange CTA) */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] pt-12 sm:pt-16 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Column */}
          <div className="lg:col-span-6 space-y-6">
            {/* Audience Toggle */}
            <div className="inline-flex items-center bg-[#f8f4f0] border border-[#c5c0b1] p-1 rounded-[12px] gap-1">
              <button
                type="button"
                onClick={() => setAudienceMode("hire")}
                className={`h-[36px] px-4 rounded-[8px] text-[12px] font-semibold tracking-[0.5px] uppercase transition-all cursor-pointer ${
                  audienceMode === "hire"
                    ? "bg-[#201515] text-[#fffefb]"
                    : "text-[#605d52] hover:text-[#201515]"
                }`}
              >
                Hire Agents
              </button>
              <button
                type="button"
                onClick={() => setAudienceMode("build")}
                className={`h-[36px] px-4 rounded-[8px] text-[12px] font-semibold tracking-[0.5px] uppercase transition-all cursor-pointer ${
                  audienceMode === "build"
                    ? "bg-[#201515] text-[#fffefb]"
                    : "text-[#605d52] hover:text-[#201515]"
                }`}
              >
                Build Workflows
              </button>
            </div>

            {/* Single Display Headline (Degular Display 56px / 500, Sentence Case) */}
            <h1 className="font-display text-[40px] sm:text-[56px] font-medium leading-[1.06] tracking-normal text-[#201515]">
              {audienceMode === "hire"
                ? "Work with the world's best in "
                : "Automate your sharpest tasks in "}
              <span className="text-[#ff4f00] inline-block">
                {ROTATING_DISCIPLINES[disciplineIdx]}
              </span>
            </h1>

            {/* Bullet List */}
            <ul className="space-y-3">
              {HERO_BULLETS.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-center gap-3 text-[18px] font-normal leading-[27px] text-[#36342e]"
                >
                  <span className="w-6 h-6 rounded-full bg-[#ff4f00]/12 text-[#ff4f00] inline-flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                  </span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            {/* Primary Orange CTA (rounded-[12px]) + Secondary Espresso CTA */}
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link href={audienceMode === "hire" ? "/agents" : "/credits"} className="btn-primary">
                {audienceMode === "hire" ? "Start Your Agent Run" : "Get Workspace Credits"}
              </Link>
              <Link href="/jobs" className="btn-secondary">
                View run history <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Right Hero Media Frame (Warm Cream-Soft #f8f4f0 rounded-12px) */}
          <div className="lg:col-span-6">
            <div className="relative bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-8 min-h-[340px] sm:min-h-[410px] flex flex-col justify-between overflow-hidden">
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 bg-[#fffefb] border border-[#c5c0b1] px-3.5 py-1.5 rounded-full text-[13px] font-semibold text-[#201515]">
                  <span className="w-2 h-2 rounded-full bg-[#ff4f00]" />
                  <span>{activeSlide.chip}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setHeroPaused((p) => !p)}
                  aria-label={heroPaused ? "Resume preview" : "Pause preview"}
                  className="w-9 h-9 rounded-[12px] bg-[#fffefb] border border-[#201515] text-[#201515] inline-flex items-center justify-center hover:bg-[#201515] hover:text-[#fffefb] transition-colors cursor-pointer"
                >
                  {heroPaused ? (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <div className="my-6 bg-[#fffefb] border border-[#201515] rounded-[12px] p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[18px] font-semibold text-[#201515]">
                        {activeSlide.title}
                      </span>
                      <span className={activeSlide.badge === "PRO+" ? "badge-pro-plus" : "badge-pro"}>
                        {activeSlide.badge}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#605d52] mt-0.5">
                      Async BullMQ worker • Live stream connected
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#f8f4f0] border border-[#c5c0b1] text-[13px] font-semibold text-[#201515]">
                    {activeSlide.credits} cr
                  </span>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-[#c5c0b1]">
                  {activeSlide.previewLines.map((line, idx) => (
                    <div key={line} className="flex items-center gap-2.5 text-[14px] text-[#36342e]">
                      <span
                        className="w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-bold shrink-0"
                        style={{
                          backgroundColor: idx === 2 ? "#ff4f00" : "#f8f4f0",
                          color: idx === 2 ? "#fffefb" : "#201515",
                          border: idx === 2 ? "none" : "1px solid #c5c0b1",
                        }}
                      >
                        {idx + 1}
                      </span>
                      <span className={idx === 2 ? "font-semibold text-[#201515]" : ""}>{line}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  {heroPreviewSlides.map((slide, idx) => (
                    <button
                      key={slide.title}
                      type="button"
                      onClick={() => setHeroSlide(idx)}
                      aria-label={`View ${slide.title}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === heroSlide ? "w-6 bg-[#ff4f00]" : "w-2 bg-[#c5c0b1]"
                      }`}
                    />
                  ))}
                </div>

                <div className="inline-flex items-center gap-2 bg-[#fffefb] border border-[#201515] rounded-full px-3.5 py-1.5">
                  <div className="w-5 h-5 rounded-full bg-[#ff4f00] flex items-center justify-center text-[10px] font-bold text-[#fffefb]">
                    {activeSlide.author.slice(0, 1)}
                  </div>
                  <span className="text-[13px] font-semibold text-[#201515]">
                    {activeSlide.author}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Full-Width Search Well + Scope Tabs + Keyword Chips */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] pb-12">
        <div className="max-w-[820px] mx-auto space-y-5">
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

          <form onSubmit={handleHeroSearch} className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${searchScope} — e.g. code review, SQL, research brief...`}
              className="w-full h-[56px] bg-[#f8f4f0] border border-[#201515] rounded-[12px] pl-5 pr-16 text-[16px] text-[#201515] placeholder-[#939084] outline-none focus:bg-[#fffefb] focus:border-[#ff4f00] focus:ring-2 focus:ring-[#ff4f00]/15 transition-all"
            />
            <button type="submit" aria-label="Search agents" className="btn-search absolute right-2 top-2">
              <Search className="w-4 h-4" />
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-[13px] font-semibold text-[#605d52] mr-1">Popular:</span>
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

      {/* 4. Dense Four-Column Agent Gallery Grid */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-8">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-[24px] font-semibold leading-[30px] tracking-[-0.6px] text-[#201515]">
              Featured Specialists
            </h2>
            <p className="text-[16px] text-[#605d52] mt-1">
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
                <div className="aspect-[4/3] w-full rounded-[12px] bg-[#f8f4f0] border border-[#c5c0b1] animate-pulse" />
                <div className="flex items-center justify-between">
                  <div className="h-4 w-32 rounded bg-[#f8f4f0] animate-pulse" />
                  <div className="h-4 w-12 rounded bg-[#f8f4f0] animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="pt-12 pb-6 flex flex-wrap items-center justify-center gap-4">
          <Link href="/agents" className="btn-continue">
            Browse all agents
          </Link>
          <Link href="/register" className="text-[14px] font-semibold text-[#605d52] hover:text-[#ff4f00]">
            or sign up for free credits
          </Link>
        </div>
      </section>

      {/* 5. Content Band Cream (#f8f4f0) + Polarity-Flipped Dark Coffee CTA Band (#201515) */}
      <section className="bg-[#f8f4f0] border-t border-[#c5c0b1] py-16 mt-10">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-[72px] space-y-14">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <span className="eyebrow-uppercase text-[#ff4f00] block">Platform Architecture</span>
            <h2 className="font-display text-[36px] sm:text-[48px] font-medium leading-[1.08] text-[#201515]">
              Built for teams shipping real AI workflows
            </h2>
            <p className="text-[18px] sm:text-[20px] font-normal leading-[30px] tracking-[-0.2px] text-[#605d52]">
              Transparent ledger accounting, deterministic queuing, and schema-enforced agent inputs
              in one warm, dependable workspace.
            </p>
          </div>

          {/* 3-up Stat Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STATS.map((s) => (
              <div
                key={s.label}
                className="bg-[#fffefb] border border-[#201515] rounded-[12px] p-8 text-center space-y-3"
              >
                <div className="font-display text-[48px] sm:text-[56px] font-medium leading-none text-[#ff4f00]">
                  {s.value}
                </div>
                <div className="eyebrow-uppercase text-[#201515]">{s.label}</div>
                <p className="text-[15px] text-[#605d52]">{s.note}</p>
              </div>
            ))}
          </div>

          {/* 2-up Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {VALUES.map((v) => {
              const Icon = v.icon;
              return (
                <div
                  key={v.title}
                  className="bg-[#fffefb] border border-[#c5c0b1] rounded-[12px] p-6 space-y-3"
                >
                  <div className="w-10 h-10 rounded-[12px] bg-[#ff4f00]/12 text-[#ff4f00] inline-flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-[20px] font-bold leading-[25px] text-[#201515]">
                    {v.title}
                  </h3>
                  <p className="text-[16px] leading-[24px] text-[#605d52]">{v.body}</p>
                </div>
              );
            })}
          </div>

          {/* 3-up Testimonial Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="bg-[#fffefb] border border-[#c5c0b1] rounded-[12px] p-6 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <span className="text-[28px] font-bold leading-none text-[#ff4f00]">&ldquo;</span>
                  <p className="text-[16px] leading-[24px] text-[#201515]">{t.quote}</p>
                </div>
                <div className="flex items-center gap-3.5 pt-2">
                  <div className="w-12 h-12 rounded-full bg-[#201515] text-[#fffefb] font-bold text-[14px] flex items-center justify-center shrink-0">
                    {t.initials}
                  </div>
                  <div>
                    <div className="text-[15px] font-semibold text-[#201515]">{t.name}</div>
                    <div className="text-[13px] text-[#939084]">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Polarity-Flipped Dark Coffee Hero CTA Band (#201515 bg, #fffefb text, #ff4f00 orange CTA) */}
          <div className="bg-[#201515] text-[#fffefb] rounded-[12px] px-6 sm:px-12 py-14 sm:py-16 text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-[#ff4f00] text-[#fffefb] mx-auto flex items-center justify-center">
              <Zap className="w-6 h-6" />
            </div>
            <h2 className="font-display text-[34px] sm:text-[48px] font-medium leading-[1.08] text-[#fffefb] max-w-2xl mx-auto">
              Ready to put specialist agents to work?
            </h2>
            <p className="text-[18px] text-[#c5c0b1] max-w-xl mx-auto">
              Create an account, receive starter credits, and run your first structured AI job in under a minute.
            </p>
            <div className="pt-2">
              <Link href="/agents" className="btn-pink">
                Explore AI Agents
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
