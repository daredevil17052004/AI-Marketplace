"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, RefreshCw, Search } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import { fetchJobs, Job } from "@/lib/api";
import { formatDate, cn } from "@/lib/utils";

export default function JobsHistoryPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>("All");
  const [search, setSearch] = useState("");
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  const loadJobs = useCallback(
    async (silent = false) => {
      if (!silent) setIsRefreshing(true);
      try {
        const res = await fetchJobs({
          page,
          limit,
          status: selectedStatus,
          search: search.trim(),
        });
        setJobs(res.data);
        setPagination(res.pagination);
        setError(null);
      } catch (e) {
        if (!silent) {
          setError(e instanceof Error ? e.message : "Failed to load jobs.");
        }
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [page, limit, selectedStatus, search]
  );

  useEffect(() => {
    let active = true;
    fetchJobs({
      page,
      limit,
      status: selectedStatus,
      search: search.trim(),
    })
      .then((res) => {
        if (!active) return;
        setJobs(res.data);
        setPagination(res.pagination);
        setError(null);
      })
      .catch((e) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : "Failed to load jobs.");
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setIsRefreshing(false);
        }
      });
    return () => {
      active = false;
    };
  }, [page, limit, selectedStatus, search]);

  const handleStatusChange = (status: string) => {
    setSelectedStatus(status);
    setPage(1);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };

  useEffect(() => {
    const hasActiveJob = jobs.some(
      (j) => j.status === "pending" || j.status === "processing"
    );

    if (hasActiveJob) {
      pollingRef.current = setInterval(() => {
        loadJobs(true);
      }, 3500);
    }

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [jobs, loadJobs]);

  const statuses = ["All", "Pending", "Processing", "Completed", "Failed"];

  return (
    <div className="bg-[#fffefb] text-[#201515] flex-1">
      <div className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-[72px] py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#c5c0b1]">
          <div className="space-y-1.5">
            <span className="eyebrow-uppercase text-[#ff4f00] block">Execution Audit Trail</span>
            <h1 className="font-display text-[32px] sm:text-[40px] font-medium leading-tight text-[#201515]">
              Job history &amp; runs
            </h1>
            <p className="text-[16px] text-[#605d52]">
              Asynchronous agent executions queued through BullMQ and Redis.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadJobs(false)}
            disabled={isRefreshing}
            className="btn-outline-sm self-start sm:self-auto"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", isRefreshing && "animate-spin")} />
            <span>Refresh</span>
          </button>
        </div>

        {error && (
          <div className="bg-[#f8f4f0] border border-[#ff4f00] rounded-[12px] px-4 py-3 text-[14px] text-[#201515]">
            {error}
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold text-[#605d52] mr-2">
              {pagination.total} {pagination.total === 1 ? "run" : "runs"}
            </span>
            {statuses.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleStatusChange(s)}
                className={selectedStatus === s ? "chip-keyword-active" : "chip-keyword-outline"}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-[280px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#605d52]" />
            <input
              type="text"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search agent or job ID..."
              className="w-full h-[40px] pl-10 pr-4 bg-[#f8f4f0] border border-[#201515] rounded-[6px] text-[14px] text-[#201515] placeholder-[#939084] outline-none focus:bg-[#fffefb] focus:border-[#ff4f00]"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] animate-pulse" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] py-16 px-6 text-center space-y-4">
            <h3 className="text-[20px] font-bold text-[#201515]">No execution runs found</h3>
            <p className="text-[15px] text-[#605d52]">
              Run an agent from the directory to view execution records here.
            </p>
            <Link href="/agents" className="btn-primary inline-flex">
              <span>Explore agents</span>
            </Link>
          </div>
        ) : (
          <div className="bg-[#fffefb] border border-[#c5c0b1] rounded-[12px] overflow-hidden">
            <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-3.5 border-b border-[#c5c0b1] bg-[#f8f4f0] text-[12px] font-bold uppercase tracking-wider text-[#605d52]">
              <div className="col-span-2">Run ID</div>
              <div className="col-span-4">Agent</div>
              <div className="col-span-3">Created</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-1 text-right">Open</div>
            </div>

            <div className="divide-y divide-[#c5c0b1]">
              {jobs.map((j) => (
                <Link
                  key={j.id}
                  href={`/jobs/${j.id}`}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4 px-6 py-4 items-center hover:bg-[#f8f4f0] transition-colors group"
                >
                  <div className="sm:col-span-2">
                    <span className="code-chip">{j.id.slice(0, 8)}</span>
                  </div>
                  <div className="sm:col-span-4 text-[15px] font-semibold text-[#201515] truncate group-hover:text-[#ff4f00] transition-colors">
                    {j.agentName || "Agent Run"}
                  </div>
                  <div className="sm:col-span-3 text-[13px] text-[#605d52]">
                    {formatDate(j.createdAt)}
                    {j.durationMs ? ` · ${j.durationMs}ms` : ""}
                  </div>
                  <div className="sm:col-span-2">
                    <StatusBadge status={j.status} />
                  </div>
                  <div className="sm:col-span-1 flex sm:justify-end">
                    <ArrowRight className="w-4 h-4 text-[#605d52] group-hover:translate-x-0.5 group-hover:text-[#ff4f00] transition-all" />
                  </div>
                </Link>
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-[#c5c0b1] bg-[#f8f4f0]">
                <span className="text-[13px] text-[#605d52]">
                  Showing {(pagination.page - 1) * pagination.limit + 1}–
                  {Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
                  {pagination.total}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={pagination.page <= 1}
                    className="btn-outline-sm disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-[13px] font-semibold text-[#201515] px-2">
                    {pagination.page} / {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    disabled={pagination.page >= pagination.totalPages}
                    className="btn-outline-sm disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
