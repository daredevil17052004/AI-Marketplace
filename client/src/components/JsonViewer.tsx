"use client";

import React, { useState } from "react";
import { Check, Copy, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface JsonViewerProps {
  data: unknown;
  title?: string;
  defaultCollapsed?: boolean;
  className?: string;
}

export default function JsonViewer({
  data,
  title = "Payload JSON",
  defaultCollapsed = false,
  className,
}: JsonViewerProps) {
  const [copied, setCopied] = useState(false);
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  const jsonString =
    typeof data === "string"
      ? (() => {
          try {
            return JSON.stringify(JSON.parse(data), null, 2);
          } catch {
            return data;
          }
        })()
      : JSON.stringify(data, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className={cn("rounded-[12px] border border-[#c5c0b1] bg-[#f8f4f0] overflow-hidden font-mono text-[12px]", className)}>
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#fffefb] border-b border-[#c5c0b1]">
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center gap-2 text-[#201515] font-semibold cursor-pointer"
        >
          {collapsed ? <ChevronRight className="w-3.5 h-3.5 text-[#605d52]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#605d52]" />}
          <span>{title}</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="btn-outline-sm h-[30px] px-3"
          title="Copy JSON"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-[#ff4f00]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3 text-[#605d52]" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {!collapsed && (
        <pre
          data-lenis-prevent
          className="p-4 overflow-auto custom-scrollbar overscroll-contain text-[#201515] leading-[20px] max-h-96"
        >
          <code>{jsonString}</code>
        </pre>
      )}
    </div>
  );
}
