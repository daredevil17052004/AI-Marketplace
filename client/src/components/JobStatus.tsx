"use client";

import { useJobStatus } from "@/hooks/useJobStatus";
import Link from "next/link";
import { Check, Copy, Sparkles } from "lucide-react";
import { useState } from "react";

interface JobStatusProps {
  jobId: string;
}

function Spinner({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-10">
      <div className="w-10 h-10 rounded-full border-2 border-[#ecebf0] border-t-[#ea4c89] animate-spin" />
      <p className="text-[14px] font-medium text-[#524b63] flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-[#ea4c89]" />
        <span>{label}</span>
      </p>
    </div>
  );
}

export default function JobStatus({ jobId }: JobStatusProps) {
  const { status, outputResult, errorMessage } = useJobStatus(jobId);
  const [copied, setCopied] = useState(false);

  const textOutput =
    outputResult === null || outputResult === undefined
      ? ""
      : typeof outputResult === "string"
        ? outputResult
        : typeof outputResult === "object" &&
            "text" in outputResult &&
            typeof (outputResult as { text: string }).text === "string"
          ? (outputResult as { text: string }).text
          : JSON.stringify(outputResult, null, 2);

  const handleCopy = () => {
    if (textOutput) {
      navigator.clipboard.writeText(textOutput);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (status === "pending") {
    return <Spinner label="Waiting in BullMQ queue…" />;
  }

  if (status === "processing") {
    return <Spinner label="Agent is analyzing and executing your request…" />;
  }

  if (status === "failed") {
    return (
      <div className="bg-[#fdedf3] border border-[#f9ccdd] rounded-[16px] p-6 mt-6">
        <p className="text-[#0d0c22] font-bold text-[14px]">Execution failed</p>
        <p className="text-[#524b63] text-[14px] mt-1">
          {errorMessage ?? "An unexpected error occurred. Please try again."}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-bold text-[#0d0c22]">Execution complete</span>

        {textOutput && (
          <button type="button" onClick={handleCopy} className="btn-outline-sm">
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#ea4c89]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy output</span>
              </>
            )}
          </button>
        )}
      </div>

      <div className="bg-[#f3f3f6] rounded-[16px] p-6">
        <pre className="text-[13px] text-[#0d0c22] whitespace-pre-wrap break-words leading-[20px] font-mono">
          {textOutput || "(No output returned)"}
        </pre>
      </div>

      <div className="flex items-center justify-between text-[12px] text-[#6e6d7a]">
        <span>Completed via BullMQ &amp; Gemini</span>
        <Link href={`/jobs/${jobId}`} className="text-[#ea4c89] hover:underline font-mono">
          {jobId}
        </Link>
      </div>
    </div>
  );
}
