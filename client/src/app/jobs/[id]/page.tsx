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
      <div className="min-h-[calc(100vh-84px)] flex items-center justify-center p-8 bg-[#fffefb]">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#c5c0b1] border-t-[#ff4f00] rounded-full animate-spin mx-auto" />
          <p className="text-[14px] text-[#605d52]">Loading run telemetry…</p>
        </div>
      </div>
    );
  }

  if (error || !displayedJob) {
    return (
      <div className="min-h-[calc(100vh-84px)] flex items-center justify-center p-8 bg-[#fffefb]">
        <div className="text-center space-y-4 max-w-md bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-8">
          <div className="w-12 h-12 rounded-full bg-[#ff4f00]/12 text-[#ff4f00] mx-auto flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h2 className="text-[20px] font-bold text-[#201515]">Job not found</h2>
          <p className="text-[14px] text-[#605d52]">{error || "Requested job ID was not found."}</p>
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
    <div className="bg-[#fffefb] text-[#201515] flex-1">
      <div className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link href="/jobs" className="btn-outline-sm">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to jobs</span>
          </Link>

          {!isTerminal && (
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f8f4f0] border border-[#ff4f00] text-[11px] font-bold uppercase tracking-wider text-[#ff4f00]">
              <span className="w-2 h-2 rounded-full bg-[#ff4f00] animate-pulse" />
              Live Stream Active
            </span>
          )}
        </div>

        {/* Metadata Card */}
        <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#c5c0b1]">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="eyebrow-uppercase text-[#605d52]">Run ID</span>
                <code className="code-chip bg-[#fffefb]">{displayedJob.id}</code>
                <button
                  type="button"
                  onClick={copyJobId}
                  className="w-7 h-7 rounded-[6px] border border-[#c5c0b1] bg-[#fffefb] inline-flex items-center justify-center text-[#605d52] hover:text-[#201515] cursor-pointer"
                  title="Copy Job ID"
                >
                  {copiedId ? (
                    <Check className="w-3.5 h-3.5 text-[#ff4f00]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <h1 className="font-display text-[28px] font-medium text-[#201515]">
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
                    <XCircle className="w-3.5 h-3.5 text-[#ff4f00]" />
                  )}
                  <span>Cancel run</span>
                </button>
              )}

              {displayedJob.status === "failed" && (
                <button
                  type="button"
                  onClick={handleRetry}
                  disabled={retrying}
                  className="btn-primary min-h-[38px] py-2 px-4 text-[14px]"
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

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-[14px]">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#939084] block">
                Created
              </span>
              <p className="font-semibold text-[#201515]">{formatDate(displayedJob.createdAt)}</p>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#939084] block">
                Completed
              </span>
              <p className="font-semibold text-[#201515]">{formatDate(displayedJob.completedAt)}</p>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#939084] block">
                Duration
              </span>
              <p className="font-mono text-[#201515]">
                {displayedJob.durationMs
                  ? `${displayedJob.durationMs}ms`
                  : displayedJob.status === "processing"
                  ? "Running…"
                  : "—"}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#939084] block">
                Runtime
              </span>
              <p className="font-semibold text-[#201515]">BullMQ &amp; Gemini</p>
            </div>
          </div>
        </div>

        {/* Input / Output Split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#c5c0b1]">
              <h2 className="text-[18px] font-semibold text-[#201515]">Input payload</h2>
              <span className="eyebrow-uppercase text-[#939084]">Parameters</span>
            </div>
            <FormattedInput inputPayload={displayedJob.inputPayload || {}} />
          </div>

          <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#c5c0b1]">
              <h2 className="text-[18px] font-semibold text-[#201515]">Output result</h2>
              <span className="eyebrow-uppercase text-[#939084]">Response</span>
            </div>

            {displayedJob.status === "failed" ? (
              <div className="bg-[#fffefb] border border-[#ff4f00] rounded-[12px] p-5 text-[14px] text-[#201515] space-y-3">
                <p className="font-bold flex items-center gap-2 text-[#ff4f00]">
                  <AlertCircle className="w-4 h-4" />
                  <span>Error reported during execution</span>
                </p>
                <p className="font-mono text-[#201515] bg-[#f8f4f0] p-3 rounded-[6px] border border-[#c5c0b1]">
                  {displayedJob.errorMessage || "Unknown error occurred during agent execution."}
                </p>
                <button
                  type="button"
                  onClick={handleRetry}
                  disabled={retrying}
                  className="btn-primary min-h-[38px] py-2 px-4 text-[14px]"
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
              <FormattedOutput
                outputResult={displayedJob.outputResult}
                agentName={displayedJob.agentName}
              />
            ) : (
              <div className="flex flex-col items-center justify-center p-12 text-center space-y-3 bg-[#fffefb] border border-[#c5c0b1] rounded-[12px]">
                <div className="w-7 h-7 border-2 border-[#c5c0b1] border-t-[#ff4f00] rounded-full animate-spin" />
                <p className="text-[14px] font-medium text-[#605d52]">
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
