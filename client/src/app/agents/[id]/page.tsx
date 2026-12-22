"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  AlertTriangle,
  RotateCcw,
  BookmarkCheck,
  ChevronDown,
  Trash2,
  X,
} from "lucide-react";
import DynamicForm from "@/components/DynamicForm";
import CollageArt from "@/components/CollageArt";
import { fetchAgent, submitJob, Agent } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

interface Preset {
  id: string;
  name: string;
  values: Record<string, unknown>;
  createdAt: string;
}

function getPresetsKey(agentId: string) {
  return `presets_${agentId}`;
}

function loadPresets(agentId: string): Preset[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(getPresetsKey(agentId)) || "[]");
  } catch {
    return [];
  }
}

function savePreset(agentId: string, preset: Preset) {
  const presets = loadPresets(agentId);
  localStorage.setItem(
    getPresetsKey(agentId),
    JSON.stringify([preset, ...presets].slice(0, 10))
  );
}

function deletePreset(agentId: string, presetId: string) {
  const presets = loadPresets(agentId).filter((p) => p.id !== presetId);
  localStorage.setItem(getPresetsKey(agentId), JSON.stringify(presets));
}

function NamePresetModal({
  onConfirm,
  onCancel,
}: {
  onConfirm: (name: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0d0c22]/40 backdrop-blur-[2px]"
      onClick={onCancel}
    >
      <div
        className="story-card border border-[#e7e7e9] p-7 w-full max-w-sm space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <h3 className="text-[20px] font-bold text-[#0d0c22]">Save as preset</h3>
          <p className="text-[13px] text-[#6e6d7a] mt-1">
            Name this parameter set so you can reload it later.
          </p>
        </div>
        <input
          autoFocus
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && name.trim() && onConfirm(name.trim())}
          placeholder="e.g. SEO blog post template"
          className="dribbble-input"
        />
        <div className="flex gap-3">
          <button type="button" onClick={onCancel} className="btn-secondary flex-1">
            Cancel
          </button>
          <button
            type="button"
            disabled={!name.trim()}
            onClick={() => name.trim() && onConfirm(name.trim())}
            className="btn-continue flex-1"
          >
            Save preset
          </button>
        </div>
      </div>
    </div>
  );
}

function AgentDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { balance, refreshBalance } = useAuth();
  const agentId = params.id as string;

  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [presets, setPresets] = useState<Preset[]>([]);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [pendingPresetValues, setPendingPresetValues] = useState<
    Record<string, unknown> | null
  >(null);
  const [showNameModal, setShowNameModal] = useState(false);

  const prefillParam = searchParams.get("prefill");
  const prefillValues: Record<string, unknown> | null = (() => {
    if (!prefillParam) return null;
    try {
      return JSON.parse(decodeURIComponent(prefillParam));
    } catch {
      return null;
    }
  })();

  const fromJobId = searchParams.get("fromJob");

  useEffect(() => {
    if (!agentId) return;
    fetchAgent(agentId)
      .then((data) => setAgent(data))
      .catch((err) => setError(err.message || "Failed to load agent details"))
      .finally(() => setLoading(false));
  }, [agentId]);

  useEffect(() => {
    if (!agentId) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) setPresets(loadPresets(agentId));
    });
    return () => {
      active = false;
    };
  }, [agentId]);

  const handleSubmit = async (formData: Record<string, unknown>) => {
    if (!agent) return;
    setSubmitting(true);
    try {
      const res = await submitJob(agent.id, formData);
      await refreshBalance();
      router.push(`/jobs/${res.id}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Job execution failed");
      setSubmitting(false);
    }
  };

  const handleSavePreset = useCallback((values: Record<string, unknown>) => {
    setPendingPresetValues(values);
    setShowNameModal(true);
  }, []);

  const confirmSavePreset = useCallback(
    (name: string) => {
      if (!pendingPresetValues) return;
      const preset: Preset = {
        id: `${Date.now()}`,
        name,
        values: pendingPresetValues,
        createdAt: new Date().toISOString(),
      };
      savePreset(agentId, preset);
      setPresets(loadPresets(agentId));
      setShowNameModal(false);
      setPendingPresetValues(null);
    },
    [agentId, pendingPresetValues]
  );

  const handleLoadPreset = (preset: Preset) => {
    setPresetsOpen(false);
    const encoded = encodeURIComponent(JSON.stringify(preset.values));
    router.replace(
      `/agents/${agentId}?prefill=${encoded}&preset=${encodeURIComponent(preset.name)}`
    );
  };

  const handleDeletePreset = (presetId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deletePreset(agentId, presetId);
    setPresets(loadPresets(agentId));
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-84px)] flex items-center justify-center p-8 bg-[#ffffff]">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#e7e7e9] border-t-[#ea4c89] rounded-full animate-spin mx-auto" />
          <p className="text-[13px] text-[#6e6d7a]">Loading agent configuration…</p>
        </div>
      </div>
    );
  }

  if (error || !agent) {
    return (
      <div className="min-h-[calc(100vh-84px)] flex items-center justify-center p-8 bg-[#ffffff]">
        <div className="text-center space-y-4 max-w-md story-card border border-[#e7e7e9] p-8">
          <div className="w-12 h-12 rounded-full bg-[#fdedf3] text-[#ea4c89] mx-auto flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h2 className="text-[20px] font-bold text-[#0d0c22]">Agent not found</h2>
          <p className="text-[13px] text-[#6e6d7a]">{error || "Requested agent does not exist."}</p>
          <Link href="/agents" className="btn-secondary inline-flex">
            <ArrowLeft className="w-4 h-4" />
            <span>Return to directory</span>
          </Link>
        </div>
      </div>
    );
  }

  const presetName = searchParams.get("preset")
    ? decodeURIComponent(searchParams.get("preset")!)
    : null;

  const prefillBanner = prefillValues ? (
    <div className="flex items-start gap-3 bg-[#fcf3fb] border border-[#f9ccdd] rounded-[12px] p-4">
      <RotateCcw className="w-4 h-4 text-[#ea4c89] shrink-0 mt-0.5" />
      <div className="text-[13px] flex-1 min-w-0">
        {presetName ? (
          <>
            <p className="font-semibold text-[#0d0c22]">Preset loaded: {presetName}</p>
            <p className="text-[#524b63] mt-0.5">
              Input fields are pre-filled from your saved preset.
            </p>
          </>
        ) : (
          <>
            <p className="font-semibold text-[#0d0c22]">
              Re-running from{" "}
              {fromJobId ? (
                <Link href={`/jobs/${fromJobId}`} className="text-[#ea4c89] underline underline-offset-4">
                  previous run
                </Link>
              ) : (
                "a previous run"
              )}
            </p>
            <p className="text-[#524b63] mt-0.5">
              Input fields are pre-filled with the same values. Edit and submit to queue a new run.
            </p>
          </>
        )}
      </div>
      <button
        type="button"
        onClick={() => router.replace(`/agents/${agentId}`)}
        className="text-[#6e6d7a] hover:text-[#0d0c22] shrink-0 cursor-pointer"
        title="Clear prefill"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  ) : null;

  const isProPlus = agent.creditCost >= 10;

  return (
    <>
      {showNameModal && (
        <NamePresetModal
          onConfirm={confirmSavePreset}
          onCancel={() => {
            setShowNameModal(false);
            setPendingPresetValues(null);
          }}
        />
      )}

      <div className="bg-[#ffffff] text-[#0d0c22] flex-1">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-8">
          <div>
            <Link href="/agents" className="btn-outline-sm">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to explore</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Specification & Presets */}
            <div className="lg:col-span-5 space-y-6">
              <div className="story-card border border-[#e7e7e9] p-6 sm:p-7 space-y-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={isProPlus ? "badge-pro-plus" : "badge-pro"}>
                      {isProPlus ? "PRO+" : "PRO"}
                    </span>
                    <span className="text-[12px] font-medium text-[#6e6d7a]">
                      {agent.category || "Autonomous Agent"}
                    </span>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#faf9fb] border border-[#e7e7e9] text-[12px] font-bold text-[#0d0c22]">
                    {agent.creditCost} credits
                  </span>
                </div>

                <CollageArt seed={`${agent.id}-${agent.name}`} variant="service" />

                <div className="space-y-2.5">
                  <h1 className="text-[24px] font-bold leading-[29px] text-[#0d0c22]">
                    {agent.name}
                  </h1>
                  <p className="text-[15px] leading-[22px] text-[#524b63]">
                    {agent.description}
                  </p>
                </div>

                {agent.tags && agent.tags.length > 0 && (
                  <div className="pt-3 flex flex-wrap gap-2">
                    {agent.tags.map((t) => (
                      <span key={t} className="chip-keyword">
                        #{t}
                      </span>
                    ))}
                  </div>
                )}

                <div className="border-t border-[#e7e7e9] divide-y divide-[#e7e7e9] text-[13px]">
                  <div className="py-3 flex items-center justify-between">
                    <span className="text-[#6e6d7a]">Execution runtime</span>
                    <span className="font-mono text-[#0d0c22]">BullMQ · Gemini</span>
                  </div>
                  <div className="py-3 flex items-center justify-between">
                    <span className="text-[#6e6d7a]">Isolation</span>
                    <span className="font-medium text-[#0d0c22]">Stateless job worker</span>
                  </div>
                  <div className="py-3 flex items-center justify-between">
                    <span className="text-[#6e6d7a]">Agent ID</span>
                    <code className="px-2 py-0.5 rounded bg-[#f3f3f6] font-mono text-[11px] text-[#3a3546]">
                      {agent.id.slice(0, 12)}
                    </code>
                  </div>
                </div>
              </div>

              {/* Saved Presets */}
              <div className="story-card border border-[#e7e7e9] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setPresetsOpen((v) => !v)}
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-[#faf9fb] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <BookmarkCheck className="w-4 h-4 text-[#ea4c89]" />
                    <span className="text-[14px] font-bold text-[#0d0c22]">Saved presets</span>
                    {presets.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#ecebf0] text-[11px] font-bold text-[#524b63]">
                        {presets.length}
                      </span>
                    )}
                  </div>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 text-[#6e6d7a] transition-transform duration-200",
                      presetsOpen && "rotate-180"
                    )}
                  />
                </button>

                {presetsOpen && (
                  <div className="border-t border-[#e7e7e9]">
                    {presets.length === 0 ? (
                      <div className="p-5 text-[13px] text-[#6e6d7a]">
                        No presets saved yet. Fill in parameters and click &ldquo;Save preset&rdquo;.
                      </div>
                    ) : (
                      <div className="divide-y divide-[#e7e7e9]">
                        {presets.map((preset) => (
                          <div
                            key={preset.id}
                            onClick={() => handleLoadPreset(preset)}
                            className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[#faf9fb] transition-colors group cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold text-[#0d0c22] truncate">
                                {preset.name}
                              </p>
                              <p className="text-[11px] text-[#98959f]">
                                {Object.keys(preset.values).length} fields
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => handleDeletePreset(preset.id, e)}
                              className="w-7 h-7 rounded-full border border-[#e7e7e9] inline-flex items-center justify-center text-[#6e6d7a] hover:text-[#ea4c89] hover:border-[#f9ccdd] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                              title="Delete preset"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Dynamic Form */}
            <div className="lg:col-span-7 story-card border border-[#e7e7e9] p-6 sm:p-8 space-y-6">
              <div className="border-b border-[#e7e7e9] pb-4 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#ea4c89]">
                  Runtime Parameters
                </span>
                <h2 className="text-[20px] font-bold text-[#0d0c22]">
                  Configure &amp; Run Agent
                </h2>
                <p className="text-[13px] text-[#6e6d7a]">
                  Provide the structured fields required by {agent.name}.
                </p>
              </div>

              <DynamicForm
                key={prefillParam || "default"}
                fields={agent.inputSchema?.fields || []}
                creditCost={agent.creditCost}
                userBalance={balance}
                onSubmit={handleSubmit}
                isLoading={submitting}
                initialValues={prefillValues ?? undefined}
                onSavePreset={handleSavePreset}
                prefillBanner={prefillBanner}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function AgentDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-84px)] flex items-center justify-center p-8 bg-[#ffffff]">
          <div className="w-8 h-8 border-2 border-[#e7e7e9] border-t-[#ea4c89] rounded-full animate-spin" />
        </div>
      }
    >
      <AgentDetailContent />
    </Suspense>
  );
}
