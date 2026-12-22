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
    <div className="bg-[#ffffff] text-[#0d0c22] flex-1">
      <div className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-[72px] py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#e7e7e9]">
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#ea4c89]">
              Execution Audit Trail
            </span>
            <h1 className="text-[28px] sm:text-[32px] font-bold leading-tight text-[#0d0c22]">
              Job history &amp; runs
            </h1>
            <p className="text-[14px] text-[#6e6d7a]">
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
          <div className="bg-[#fdedf3] border border-[#f9ccdd] rounded-[12px] px-4 py-3 text-[13px] text-[#0d0c22]">
            {error}
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-bold text-[#6e6d7a] mr-2">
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
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#6e6d7a]" />
            <input
              type="text"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search agent or job ID..."
              className="w-full h-[38px] pl-10 pr-4 bg-[#f3f3f6] rounded-full text-[13px] text-[#060318] placeholder-[#6e6d7a] outline-none focus:bg-[#ffffff] focus:ring-2 focus:ring-[#ea4c89]/20"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 bg-[#f3f3f6] rounded-[12px] animate-pulse" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="story-card border border-[#e7e7e9] py-16 px-6 text-center space-y-4">
            <h3 className="text-[20px] font-bold text-[#0d0c22]">No execution runs found</h3>
            <p className="text-[14px] text-[#6e6d7a]">
              Run an agent from the directory to view execution records here.
            </p>
            <Link href="/agents" className="btn-continue inline-flex">
              <span>Explore agents</span>
            </Link>
          </div>
        ) : (
          <div className="story-card border border-[#e7e7e9] overflow-hidden">
            <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-3.5 border-b border-[#e7e7e9] bg-[#faf9fb] text-[11px] font-bold uppercase tracking-wider text-[#6e6d7a]">
              <div className="col-span-2">Run ID</div>
              <div className="col-span-4">Agent</div>
              <div className="col-span-3">Created</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-1 text-right">Open</div>
            </div>

            <div className="divide-y divide-[#e7e7e9]">
              {jobs.map((j) => (
                <Link
                  key={j.id}
                  href={`/jobs/${j.id}`}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4 px-6 py-4 items-center hover:bg-[#faf9fb] transition-colors group"
                >
                  <div className="sm:col-span-2">
                    <span className="px-2 py-0.5 rounded bg-[#f3f3f6] font-mono text-[11px] text-[#524b63]">
                      {j.id.slice(0, 8)}
                    </span>
                  </div>
                  <div className="sm:col-span-4 text-[14px] font-semibold text-[#0d0c22] truncate">
                    {j.agentName || "Agent Run"}
                  </div>
                  <div className="sm:col-span-3 text-[13px] text-[#6e6d7a]">
                    {formatDate(j.createdAt)}
                    {j.durationMs ? ` · ${j.durationMs}ms` : ""}
                  </div>
                  <div className="sm:col-span-2">
                    <StatusBadge status={j.status} />
                  </div>
                  <div className="sm:col-span-1 flex sm:justify-end">
                    <ArrowRight className="w-4 h-4 text-[#6e6d7a] group-hover:translate-x-0.5 group-hover:text-[#0d0c22] transition-all" />
                  </div>
                </Link>
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-[#e7e7e9] bg-[#faf9fb]">
                <span className="text-[12px] text-[#6e6d7a]">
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
                  <span className="text-[12px] font-semibold text-[#524b63] px-2">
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
