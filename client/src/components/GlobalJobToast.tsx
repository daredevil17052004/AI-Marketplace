"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle, ArrowRight, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useRuntimeConfig } from "@/contexts/RuntimeConfigContext";
import { getAccessToken } from "@/lib/auth";
import { getWebSocketUrl } from "@/lib/ws";

interface JobToast {
  jobId: string;
  status: "completed" | "failed";
  errorMessage?: string;
}

export default function GlobalJobToast() {
  const { user } = useAuth();
  const { wsUrl, backendUrl } = useRuntimeConfig();
  const pathname = usePathname();
  const router = useRouter();
  const [activeToast, setActiveToast] = useState<JobToast | null>(null);

  useEffect(() => {
    if (!user) return;
    const token = getAccessToken();
    if (!token) return;

    let ws: WebSocket | null = null;
    let timeoutId: NodeJS.Timeout | null = null;

    try {
      const wsBase = getWebSocketUrl(wsUrl, backendUrl);
      const wsEndpoint = `${wsBase}?token=${token}`;
      ws = new WebSocket(wsEndpoint);

      ws.onmessage = (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          if (data.status === "completed" || data.status === "failed") {
            if (pathname === `/jobs/${data.jobId}`) return;

            setActiveToast({
              jobId: data.jobId,
              status: data.status,
              errorMessage: data.errorMessage,
            });

            if (timeoutId) clearTimeout(timeoutId);
            timeoutId = setTimeout(() => setActiveToast(null), 7000);
          }
        } catch {}
      };
    } catch {}

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (ws) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.close();
        } else if (ws.readyState === WebSocket.CONNECTING) {
          ws.onopen = () => ws?.close();
        }
      }
    };
  }, [user, pathname, wsUrl, backendUrl]);

  if (!activeToast) return null;

  const isSuccess = activeToast.status === "completed";

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-[#fffefb] text-[#201515] border border-[#201515] rounded-[12px] shadow-lg p-4 flex items-start gap-3">
      <div className="w-8 h-8 rounded-full bg-[#f8f4f0] border border-[#c5c0b1] flex items-center justify-center shrink-0">
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-[#ff4f00]" />
        ) : (
          <AlertCircle className="w-4 h-4 text-[#ff4f00]" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <h4 className="text-[14px] font-bold text-[#201515]">
          {isSuccess ? "Agent run completed" : "Agent run failed"}
        </h4>
        <p className="text-[13px] text-[#605d52] truncate mt-0.5">
          {isSuccess ? "Output is ready for review." : activeToast.errorMessage || "An error occurred."}
        </p>

        <button
          type="button"
          onClick={() => {
            router.push(`/jobs/${activeToast.jobId}`);
            setActiveToast(null);
          }}
          className="btn-primary min-h-[36px] py-1.5 px-4 text-[13px] mt-3"
        >
          <span>View output</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => setActiveToast(null)}
        className="text-[#939084] hover:text-[#201515] transition-colors cursor-pointer"
        aria-label="Close notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
