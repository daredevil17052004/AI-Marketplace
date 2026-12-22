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
    <div className={cn("rounded-[12px] border border-[#e7e7e9] bg-[#f3f3f6] overflow-hidden font-mono text-[12px]", className)}>
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#ffffff] border-b border-[#e7e7e9]">
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center gap-2 text-[#0d0c22] font-semibold cursor-pointer"
        >
          {collapsed ? <ChevronRight className="w-3.5 h-3.5 text-[#6e6d7a]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#6e6d7a]" />}
          <span>{title}</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="btn-outline-sm h-[28px] px-3"
          title="Copy JSON"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-[#ea4c89]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3 text-[#6e6d7a]" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {!collapsed && (
        <pre
          data-lenis-prevent
          className="p-4 overflow-auto custom-scrollbar overscroll-contain text-[#0d0c22] leading-[20px] max-h-96"
        >
          <code>{jsonString}</code>
        </pre>
      )}
    </div>
  );
}
