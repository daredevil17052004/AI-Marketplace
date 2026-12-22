"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Coins, Activity, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import NumberTicker from "@/components/NumberTicker";
import StatusBadge from "@/components/StatusBadge";
import { fetchJobs, Job, fetchCreditLedger, CreditLedgerItem } from "@/lib/api";
import { formatDate } from "@/lib/utils";

export default function DashboardPage() {
  const { user, balance } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [ledger, setLedger] = useState<CreditLedgerItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [jobsRes, ledgerData] = await Promise.all([
          fetchJobs(),
          fetchCreditLedger(),
        ]);
        setJobs(jobsRes?.data || []);
        setLedger(ledgerData || []);
      } catch (err) {
        console.error("Dashboard data load error:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const totalJobs = jobs.length;
  const completedJobs = jobs.filter((j) => j.status === "completed").length;
  const successRate = totalJobs > 0 ? Math.round((completedJobs / totalJobs) * 100) : 100;
  const totalSpent = ledger
    .filter((tx) => tx.amount < 0)
    .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);

  return (
    <div className="bg-[#ffffff] text-[#0d0c22] flex-1">
      <div className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-[72px] py-12 space-y-12">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-[#e7e7e9]">
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#ea4c89]">
              Workspace Overview
            </span>
            <h1 className="text-[28px] sm:text-[32px] font-bold leading-tight text-[#0d0c22]">
              Welcome back, {user?.email?.split("@")[0] || "Operator"}
            </h1>
            <p className="text-[14px] text-[#6e6d7a]">
              Monitor your credit balance, recent agent executions, and completion metrics.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link href="/agents" className="btn-primary">
              <span>Launch agent</span>
            </Link>
            <Link href="/credits" className="btn-secondary">
              <span>Top up credits</span>
            </Link>
          </div>
        </div>

        {/* 3 White Soft-Shadow Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="story-card border border-[#e7e7e9] p-7 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-[1px] text-[#6e6d7a]">
                  Available Credits
                </span>
                <span className="w-8 h-8 rounded-full bg-[#fdedf3] text-[#ea4c89] flex items-center justify-center">
                  <Coins className="w-4 h-4" />
                </span>
              </div>
              <div className="font-expanded text-[44px] font-semibold leading-none text-[#ea4c89]">
                <NumberTicker value={balance} />
              </div>
            </div>
            <div className="pt-4 border-t border-[#e7e7e9] flex items-center justify-between text-[13px] text-[#6e6d7a]">
              <span>Pay-per-run balance</span>
              <Link href="/credits" className="btn-outline-sm">
                Manage
              </Link>
            </div>
          </div>

          <div className="story-card border border-[#e7e7e9] p-7 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-[1px] text-[#6e6d7a]">
                  Jobs Processed
                </span>
                <span className="w-8 h-8 rounded-full bg-[#faf9fb] text-[#3a3546] flex items-center justify-center">
                  <Activity className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-3">
                <span className="font-expanded text-[44px] font-semibold leading-none text-[#0d0c22]">
                  <NumberTicker value={totalJobs} />
                </span>
                <span className="badge-pro">{successRate}% success</span>
              </div>
            </div>
            <div className="pt-4 border-t border-[#e7e7e9] space-y-2">
              <div className="w-full bg-[#f3f3f6] h-2 rounded-full overflow-hidden">
                <div
                  style={{ width: `${successRate}%` }}
                  className="bg-[#0d0c22] h-full rounded-full transition-all duration-500"
                />
              </div>
            </div>
          </div>

          <div className="story-card border border-[#e7e7e9] p-7 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-[1px] text-[#6e6d7a]">
                  Lifetime Consumption
                </span>
                <span className="w-8 h-8 rounded-full bg-[#faf9fb] text-[#3a3546] flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-expanded text-[44px] font-semibold leading-none text-[#0d0c22]">
                  <NumberTicker value={totalSpent} />
                </span>
                <span className="text-[13px] font-medium text-[#6e6d7a]">credits</span>
              </div>
            </div>
            <div className="pt-4 border-t border-[#e7e7e9] flex items-center justify-between text-[13px] text-[#6e6d7a]">
              <span>Metered across runs</span>
              <Link href="/jobs" className="btn-outline-sm">
                History
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Executions */}
        <div className="story-card border border-[#e7e7e9] p-6 sm:p-8 space-y-4">
          <div className="pb-4 border-b border-[#e7e7e9] flex items-center justify-between">
            <div>
              <h2 className="text-[18px] font-bold text-[#0d0c22]">Recent Executions</h2>
              <p className="text-[13px] text-[#6e6d7a]">Latest runs across all AI agents.</p>
            </div>
            <Link href="/jobs" className="btn-outline-sm">
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="py-12 text-center text-[13px] text-[#6e6d7a]">
              Loading activity…
            </div>
          ) : jobs.length === 0 ? (
            <div className="py-12 text-center space-y-4">
              <p className="text-[18px] font-bold text-[#0d0c22]">No agent runs yet</p>
              <p className="text-[14px] text-[#6e6d7a]">
                Run an agent from the directory to inspect outputs here.
              </p>
              <Link href="/agents" className="btn-continue inline-flex">
                <span>Launch first agent</span>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#e7e7e9]">
              {jobs.slice(0, 6).map((j) => (
                <Link
                  key={j.id}
                  href={`/jobs/${j.id}`}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#faf9fb] transition-colors px-3 -mx-3 rounded-[10px] group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="px-2 py-0.5 rounded bg-[#f3f3f6] font-mono text-[11px] font-medium text-[#524b63] shrink-0">
                      {j.id.slice(0, 8)}
                    </span>
                    <span className="text-[14px] font-semibold text-[#0d0c22] truncate">
                      {j.agentName || "Agent Run"}
                    </span>
                    <span className="text-[12px] text-[#98959f] hidden sm:inline">
                      {formatDate(j.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <StatusBadge status={j.status} />
                    <ArrowRight className="w-4 h-4 text-[#6e6d7a] group-hover:translate-x-0.5 group-hover:text-[#0d0c22] transition-all" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
