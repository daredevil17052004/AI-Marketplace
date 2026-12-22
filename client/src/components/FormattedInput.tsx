"use client";

import React, { useState } from "react";
import { Copy, Check, FileCode, SlidersHorizontal } from "lucide-react";
import JsonViewer from "./JsonViewer";

interface FormattedInputProps {
  inputPayload: Record<string, unknown> | unknown;
}

export default function FormattedInput({ inputPayload }: FormattedInputProps) {
  const [viewMode, setViewMode] = useState<"formatted" | "raw">("formatted");
  const [copied, setCopied] = useState(false);

  const payloadObj =
    inputPayload && typeof inputPayload === "object"
      ? (inputPayload as Record<string, unknown>)
      : {};

  const entries = Object.entries(payloadObj);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(inputPayload, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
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
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Parameters</span>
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

        <button
          type="button"
          onClick={handleCopy}
          className="btn-outline-sm"
          title="Copy input payload"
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
      </div>

      {viewMode === "formatted" && entries.length > 0 ? (
        <div
          data-lenis-prevent
          className="space-y-3 max-h-[460px] sm:max-h-[520px] overflow-y-auto custom-scrollbar overscroll-contain pr-1"
        >
          {entries.map(([key, val]) => {
            const isLongText = typeof val === "string" && val.length > 60;
            return (
              <div
                key={key}
                className="p-4 rounded-[12px] bg-[#f8f4f0] border border-[#c5c0b1] space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold uppercase tracking-[0.5px] text-[#605d52]">
                    {key.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}
                  </span>
                  <span className="badge-pro">{typeof val}</span>
                </div>
                {isLongText ? (
                  <p
                    data-lenis-prevent
                    className="text-[13px] text-[#201515] leading-[20px] whitespace-pre-wrap bg-[#fffefb] p-3 rounded-[6px] border border-[#c5c0b1] max-h-40 overflow-y-auto custom-scrollbar overscroll-contain"
                  >
                    {String(val)}
                  </p>
                ) : (
                  <div className="text-[14px] font-medium text-[#201515]">
                    {typeof val === "object" ? JSON.stringify(val) : String(val)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div
          data-lenis-prevent
          className="max-h-[460px] sm:max-h-[520px] overflow-y-auto custom-scrollbar overscroll-contain rounded-[12px]"
        >
          <JsonViewer data={inputPayload || {}} title="Input Parameters JSON" />
        </div>
      )}
    </div>
  );
}
