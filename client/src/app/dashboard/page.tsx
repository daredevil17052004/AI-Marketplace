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
    <div className="bg-[#fffefb] text-[#201515] flex-1">
      <div className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-[72px] py-12 space-y-12">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-[#c5c0b1]">
          <div className="space-y-1.5">
            <span className="eyebrow-uppercase text-[#ff4f00] block">Workspace Overview</span>
            <h1 className="font-display text-[32px] sm:text-[40px] font-medium leading-tight text-[#201515]">
              Welcome back, {user?.email?.split("@")[0] || "Operator"}
            </h1>
            <p className="text-[16px] text-[#605d52]">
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

        {/* 3 Warm Cream Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="eyebrow-uppercase text-[#605d52]">Available Credits</span>
                <span className="w-9 h-9 rounded-full bg-[#ff4f00]/12 text-[#ff4f00] flex items-center justify-center">
                  <Coins className="w-4 h-4" />
                </span>
              </div>
              <div className="font-display text-[48px] font-medium leading-none text-[#ff4f00]">
                <NumberTicker value={balance} />
              </div>
            </div>
            <div className="pt-4 border-t border-[#c5c0b1] flex items-center justify-between text-[14px] text-[#605d52]">
              <span>Pay-per-run balance</span>
              <Link href="/credits" className="btn-outline-sm">
                Manage
              </Link>
            </div>
          </div>

          <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="eyebrow-uppercase text-[#605d52]">Jobs Processed</span>
                <span className="w-9 h-9 rounded-full bg-[#fffefb] border border-[#c5c0b1] text-[#201515] flex items-center justify-center">
                  <Activity className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-3">
                <span className="font-display text-[48px] font-medium leading-none text-[#201515]">
                  <NumberTicker value={totalJobs} />
                </span>
                <span className="badge-pro">{successRate}% success</span>
              </div>
            </div>
            <div className="pt-4 border-t border-[#c5c0b1] space-y-2">
              <div className="w-full bg-[#fffefb] border border-[#c5c0b1] h-2.5 rounded-full overflow-hidden">
                <div
                  style={{ width: `${successRate}%` }}
                  className="bg-[#ff4f00] h-full rounded-full transition-all duration-500"
                />
              </div>
            </div>
          </div>

          <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="eyebrow-uppercase text-[#605d52]">Lifetime Consumption</span>
                <span className="w-9 h-9 rounded-full bg-[#fffefb] border border-[#c5c0b1] text-[#201515] flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-[48px] font-medium leading-none text-[#201515]">
                  <NumberTicker value={totalSpent} />
                </span>
                <span className="text-[14px] font-semibold text-[#605d52]">credits</span>
              </div>
            </div>
            <div className="pt-4 border-t border-[#c5c0b1] flex items-center justify-between text-[14px] text-[#605d52]">
              <span>Metered across runs</span>
              <Link href="/jobs" className="btn-outline-sm">
                History
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Executions */}
        <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-8 space-y-4">
          <div className="pb-4 border-b border-[#c5c0b1] flex items-center justify-between">
            <div>
              <h2 className="text-[20px] font-bold text-[#201515]">Recent Executions</h2>
              <p className="text-[14px] text-[#605d52]">Latest runs across all AI agents.</p>
            </div>
            <Link href="/jobs" className="btn-outline-sm">
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="py-12 text-center text-[14px] text-[#605d52]">Loading activity…</div>
          ) : jobs.length === 0 ? (
            <div className="py-12 text-center space-y-4 bg-[#fffefb] border border-[#c5c0b1] rounded-[12px]">
              <p className="text-[20px] font-bold text-[#201515]">No agent runs yet</p>
              <p className="text-[15px] text-[#605d52]">
                Run an agent from the directory to inspect outputs here.
              </p>
              <Link href="/agents" className="btn-primary inline-flex">
                <span>Launch first agent</span>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#c5c0b1] bg-[#fffefb] rounded-[12px] border border-[#c5c0b1] px-4">
              {jobs.slice(0, 6).map((j) => (
                <Link
                  key={j.id}
                  href={`/jobs/${j.id}`}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#f8f4f0] transition-colors px-3 -mx-3 rounded-[8px] group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="code-chip shrink-0">{j.id.slice(0, 8)}</span>
                    <span className="text-[15px] font-semibold text-[#201515] truncate group-hover:text-[#ff4f00] transition-colors">
                      {j.agentName || "Agent Run"}
                    </span>
                    <span className="text-[13px] text-[#939084] hidden sm:inline">
                      {formatDate(j.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <StatusBadge status={j.status} />
                    <ArrowRight className="w-4 h-4 text-[#605d52] group-hover:translate-x-0.5 group-hover:text-[#ff4f00] transition-all" />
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
