"use client";

import React, { useState } from "react";
import {
  Copy,
  Check,
  Download,
  Sparkles,
  FileCode,
  AlignLeft,
} from "lucide-react";
import MarkdownRenderer from "./MarkdownRenderer";
import JsonViewer from "./JsonViewer";

interface FormattedOutputProps {
  outputResult: unknown;
  agentName?: string;
}

export default function FormattedOutput({ outputResult, agentName }: FormattedOutputProps) {
  const [viewMode, setViewMode] = useState<"formatted" | "raw">("formatted");
  const [copied, setCopied] = useState(false);

  let textOutput = "";

  if (typeof outputResult === "string") {
    textOutput = outputResult;
  } else if (outputResult && typeof outputResult === "object") {
    const obj = outputResult as Record<string, unknown>;
    if (typeof obj.text === "string") {
      textOutput = obj.text;
    } else if (typeof obj.response === "string") {
      textOutput = obj.response;
    } else if (typeof obj.result === "string") {
      textOutput = obj.result;
    } else if (typeof obj.output === "string") {
      textOutput = obj.output;
    } else {
      textOutput = JSON.stringify(obj, null, 2);
    }
  }

  const wordCount = textOutput ? textOutput.trim().split(/\s+/).filter(Boolean).length : 0;
  const charCount = textOutput.length;

  const handleCopy = async () => {
    try {
      const contentToCopy =
        viewMode === "formatted"
          ? textOutput
          : JSON.stringify(outputResult, null, 2);
      await navigator.clipboard.writeText(contentToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    const ext = viewMode === "formatted" ? "md" : "json";
    const content =
      viewMode === "formatted"
        ? textOutput
        : JSON.stringify(outputResult, null, 2);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${agentName ? agentName.toLowerCase().replace(/\s+/g, "-") : "agent"}-output.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center p-1 rounded-[12px] bg-[#f8f4f0] border border-[#c5c0b1]">
          <button
            type="button"
            onClick={() => setViewMode("formatted")}
            className={
              viewMode === "formatted"
                ? "search-tab-active h-[34px] rounded-[8px] bg-[#201515] text-[#fffefb]"
                : "search-tab-inactive h-[34px] rounded-[8px]"
            }
          >
            <Sparkles className="w-3.5 h-3.5 text-[#ff4f00]" />
            <span>Formatted</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("raw")}
            className={
              viewMode === "raw"
                ? "search-tab-active h-[34px] rounded-[8px] bg-[#201515] text-[#fffefb]"
                : "search-tab-inactive h-[34px] rounded-[8px]"
            }
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>Raw JSON</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {viewMode === "formatted" && textOutput && (
            <div className="hidden sm:flex items-center gap-1.5 text-[12px] text-[#939084] px-2">
              <AlignLeft className="w-3 h-3" />
              <span>{wordCount} words</span>
              <span>·</span>
              <span>{charCount} chars</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="btn-outline-sm"
            title="Copy output"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#ff4f00]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="btn-filter-icon w-[36px] h-[36px]"
            title="Download file"
            aria-label="Download output"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {viewMode === "formatted" ? (
        <div
          data-lenis-prevent
          className="p-6 rounded-[12px] bg-[#f8f4f0] border border-[#c5c0b1] max-h-[460px] sm:max-h-[520px] overflow-y-auto custom-scrollbar overscroll-contain"
        >
          {textOutput ? (
            <MarkdownRenderer content={textOutput} />
          ) : (
            <div className="text-[14px] text-[#939084] italic">No output text available.</div>
          )}
        </div>
      ) : (
        <div
          data-lenis-prevent
          className="max-h-[460px] sm:max-h-[520px] overflow-y-auto custom-scrollbar overscroll-contain rounded-[12px]"
        >
          <JsonViewer data={outputResult || {}} title="Complete Execution Output" />
        </div>
      )}
    </div>
  );
}
