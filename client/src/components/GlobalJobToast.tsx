"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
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
            // Don't toast if the user is already looking at this exact job's page
            if (pathname === `/jobs/${data.jobId}`) return;

            setActiveToast({
              jobId: data.jobId,
              status: data.status,
              errorMessage: data.errorMessage,
            });

            // Auto-dismiss after 7 seconds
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
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-white border border-[#EAE3D9] rounded-2xl shadow-xl p-4 flex items-start gap-3"
      >
        <div className={`p-2 rounded-xl shrink-0 ${isSuccess ? "bg-[#ECFDF5] text-[#059669]" : "bg-[#FFF1F2] text-[#E11D48]"}`}>
          {isSuccess ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
        </div>

        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-bold text-[#201515]">
            {isSuccess ? "Agent Execution Completed!" : "Agent Execution Failed"}
          </h4>
          <p className="text-[11px] text-[#5C524C] truncate mt-0.5">
            {isSuccess ? "Your agent has finished generating output." : activeToast.errorMessage || "An error occurred."}
          </p>

          <button
            type="button"
            onClick={() => {
              router.push(`/jobs/${activeToast.jobId}`);
              setActiveToast(null);
            }}
            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#FF4F00] hover:text-[#D43F00] transition-colors cursor-pointer"
          >
            <span>View Result</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveToast(null)}
          className="text-[#887E78] hover:text-[#201515] p-1 rounded-lg"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </motion.div>
    </AnimatePresence>
  );
}