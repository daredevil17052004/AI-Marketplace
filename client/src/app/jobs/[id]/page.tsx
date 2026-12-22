"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Bot,
  Copy,
  Check,
  AlertCircle,
  RotateCcw,
  XCircle,
  Loader2,
} from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import FormattedOutput from "@/components/FormattedOutput";
import FormattedInput from "@/components/FormattedInput";
import { fetchJob, submitJob, cancelJob, Job } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { useJobStatus } from "@/hooks/useJobStatus";

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const jobId = params.id as string;

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const liveUpdate = useJobStatus(jobId);

  const handleCancel = async () => {
    if (!confirm("Cancel this execution? Credits will be refunded.")) return;
    setCancelling(true);
    try {
      await cancelJob(jobId);
      setJob((prev) =>
        prev ? { ...prev, status: "failed", errorMessage: "Cancelled by user" } : null
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to cancel job.");
    } finally {
      setCancelling(false);
    }
  };

  const handleRetry = async () => {
    if (!displayedJob) return;
    setRetrying(true);
    try {
      const newJob = await submitJob(displayedJob.agentId, displayedJob.inputPayload || {});
      router.push(`/jobs/${newJob.id}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to retry job.");
      setRetrying(false);
    }
  };

  useEffect(() => {
    if (!jobId) return;
    let ignore = false;

    fetchJob(jobId)
      .then((data) => {
        if (!ignore) {
          setJob(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Failed to load job.");
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [jobId]);

  const displayedJob: Job | null = job
    ? job.status !== "completed" &&
      job.status !== "failed" &&
      liveUpdate.status &&
      liveUpdate.status !== "pending"
      ? {
          ...job,
          status: liveUpdate.status,
          outputResult: liveUpdate.outputResult ?? job.outputResult,
          errorMessage: liveUpdate.errorMessage ?? job.errorMessage,
        }
      : job
    : null;

  const copyJobId = async () => {
    if (!jobId) return;
    await navigator.clipboard.writeText(jobId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-84px)] flex items-center justify-center p-8 bg-[#ffffff]">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#e7e7e9] border-t-[#ea4c89] rounded-full animate-spin mx-auto" />
          <p className="text-[13px] text-[#6e6d7a]">Loading run telemetry…</p>
        </div>
      </div>
    );
  }

  if (error || !displayedJob) {
    return (
      <div className="min-h-[calc(100vh-84px)] flex items-center justify-center p-8 bg-[#ffffff]">
        <div className="text-center space-y-4 max-w-md story-card border border-[#e7e7e9] p-8">
          <div className="w-12 h-12 rounded-full bg-[#fdedf3] text-[#ea4c89] mx-auto flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h2 className="text-[20px] font-bold text-[#0d0c22]">Job not found</h2>
          <p className="text-[13px] text-[#6e6d7a]">{error || "Requested job ID was not found."}</p>
          <Link href="/jobs" className="btn-secondary inline-flex">
            <ArrowLeft className="w-4 h-4" />
            <span>Return to job history</span>
          </Link>
        </div>
      </div>
    );
  }

  const isTerminal = displayedJob.status === "completed" || displayedJob.status === "failed";

  return (
    <div className="bg-[#ffffff] text-[#0d0c22] flex-1">
      <div className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link href="/jobs" className="btn-outline-sm">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to jobs</span>
          </Link>

          {!isTerminal && (
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#fcf3fb] border border-[#f9ccdd] text-[11px] font-bold uppercase tracking-wider text-[#ea4c89]">
              <span className="w-2 h-2 rounded-full bg-[#ea4c89] animate-pulse" />
              Live Stream Active
            </span>
          )}
        </div>

        {/* Metadata Story Card */}
        <div className="story-card border border-[#e7e7e9] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#e7e7e9]">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#6e6d7a]">
                  Run ID
                </span>
                <code className="px-2.5 py-0.5 rounded bg-[#f3f3f6] font-mono text-[12px] text-[#3a3546]">
                  {displayedJob.id}
                </code>
                <button
                  type="button"
                  onClick={copyJobId}
                  className="w-7 h-7 rounded-full border border-[#e7e7e9] inline-flex items-center justify-center text-[#6e6d7a] hover:text-[#0d0c22] cursor-pointer"
                  title="Copy Job ID"
                >
                  {copiedId ? (
                    <Check className="w-3.5 h-3.5 text-[#ea4c89]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <h1 className="text-[24px] font-bold text-[#0d0c22]">
                {displayedJob.agentName || displayedJob.agentId}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge status={displayedJob.status} />

              {!isTerminal && (
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={cancelling}
                  className="btn-outline-sm"
                  title="Cancel execution and refund credits"
                >
                  {cancelling ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-[#ea4c89]" />
                  )}
                  <span>Cancel run</span>
                </button>
              )}

              {displayedJob.status === "failed" && (
                <button
                  type="button"
                  onClick={handleRetry}
                  disabled={retrying}
                  className="btn-continue"
                >
                  {retrying ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" />
                  )}
                  <span>Retry</span>
                </button>
              )}

              <Link
                href={`/agents/${displayedJob.agentId}?prefill=${encodeURIComponent(
                  JSON.stringify(displayedJob.inputPayload || {})
                )}&fromJob=${displayedJob.id}`}
                className="btn-secondary"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Re-run with inputs</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-[13px]">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#98959f] block">
                Created
              </span>
              <p className="font-medium text-[#0d0c22]">{formatDate(displayedJob.createdAt)}</p>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#98959f] block">
                Completed
              </span>
              <p className="font-medium text-[#0d0c22]">{formatDate(displayedJob.completedAt)}</p>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#98959f] block">
                Duration
              </span>
              <p className="font-mono text-[#0d0c22]">
                {displayedJob.durationMs
                  ? `${displayedJob.durationMs}ms`
                  : displayedJob.status === "processing"
                  ? "Running…"
                  : "—"}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#98959f] block">
                Runtime
              </span>
              <p className="font-medium text-[#0d0c22]">BullMQ &amp; Gemini</p>
            </div>
          </div>
        </div>

        {/* Input / Output Split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="story-card border border-[#e7e7e9] p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#e7e7e9]">
              <h2 className="text-[16px] font-bold text-[#0d0c22]">Input payload</h2>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#98959f]">
                Parameters
              </span>
            </div>
            <FormattedInput inputPayload={displayedJob.inputPayload || {}} />
          </div>

          <div className="story-card border border-[#e7e7e9] p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#e7e7e9]">
              <h2 className="text-[16px] font-bold text-[#0d0c22]">Output result</h2>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#98959f]">
                Response
              </span>
            </div>

            {displayedJob.status === "failed" ? (
              <div className="bg-[#fdedf3] border border-[#f9ccdd] rounded-[12px] p-5 text-[13px] text-[#0d0c22] space-y-3">
                <p className="font-bold flex items-center gap-2 text-[#ea4c89]">
                  <AlertCircle className="w-4 h-4" />
                  <span>Error reported during execution</span>
                </p>
                <p className="font-mono text-[#0d0c22] bg-[#ffffff] p-3 rounded-[8px] border border-[#f9ccdd]">
                  {displayedJob.errorMessage || "Unknown error occurred during agent execution."}
                </p>
                <button
                  type="button"
                  onClick={handleRetry}
                  disabled={retrying}
                  className="btn-continue"
                >
                  {retrying ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" />
                  )}
                  <span>Retry execution</span>
                </button>
              </div>
            ) : displayedJob.status === "completed" ? (
              <FormattedOutput outputResult={displayedJob.outputResult} agentName={displayedJob.agentName} />
            ) : (
              <div className="flex flex-col items-center justify-center p-12 text-center space-y-3 bg-[#f3f3f6] rounded-[12px]">
                <div className="w-7 h-7 border-2 border-[#e7e7e9] border-t-[#ea4c89] rounded-full animate-spin" />
                <p className="text-[13px] font-medium text-[#524b63]">
                  Agent is running in the worker queue…
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
