"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Sparkles,
  Zap,
  Sliders,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { fetchAgent, updateAdminAgent, SchemaField } from "@/lib/api";

export default function EditAgentPage() {
  const params = useParams();
  const router = useRouter();
  const agentId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [creditCost, setCreditCost] = useState(2);
  const [category, setCategory] = useState("Developer");
  const [isActive, setIsActive] = useState(true);
  const [fields, setFields] = useState<SchemaField[]>([]);

  const [showAddField, setShowAddField] = useState(false);
  const [newFieldName, setNewFieldName] = useState("");
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [newFieldType, setNewFieldType] = useState<SchemaField["type"]>("text");
  const [newFieldRequired, setNewFieldRequired] = useState(false);
  const [newFieldPlaceholder, setNewFieldPlaceholder] = useState("");
  const [newFieldOptions, setNewFieldOptions] = useState("");

  useEffect(() => {
    if (!agentId) return;
    fetchAgent(agentId)
      .then((agent) => {
        setName(agent.name);
        setDescription(agent.description);
        setSystemPrompt(agent.systemPrompt || "");
        setCreditCost(agent.creditCost);
        setCategory(agent.category || "Developer");
        setIsActive(agent.isActive !== false);
        setFields(agent.inputSchema?.fields || []);
      })
      .catch((err) => setError(err.message || "Failed to load agent"))
      .finally(() => setLoading(false));
  }, [agentId]);

  const handleAddField = () => {
    if (!newFieldName.trim()) return;
    const cleanName = newFieldName.trim().replace(/\s+/g, "_").toLowerCase();

    const newField: SchemaField = {
      name: cleanName,
      label: newFieldLabel.trim() || newFieldName.trim(),
      type: newFieldType,
      required: newFieldRequired,
      placeholder: newFieldPlaceholder.trim() || undefined,
      options:
        newFieldType === "select" && newFieldOptions.trim()
          ? newFieldOptions
              .split(",")
              .map((o) => o.trim())
              .filter(Boolean)
          : undefined,
    };

    setFields([...fields, newField]);
    setNewFieldName("");
    setNewFieldLabel("");
    setNewFieldPlaceholder("");
    setNewFieldOptions("");
    setNewFieldRequired(false);
    setShowAddField(false);
  };

  const handleRemoveField = (index: number) => {
    setFields(fields.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim()) {
      alert("Please fill in Agent Name and Description.");
      return;
    }

    setSaving(true);
    try {
      await updateAdminAgent(agentId, {
        name,
        description,
        systemPrompt,
        creditCost: Number(creditCost),
        category,
        isActive,
        inputSchema: {
          fields,
        },
      });
      router.push("/admin");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update agent");
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-84px)] flex items-center justify-center p-8 bg-[#fffefb]">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#c5c0b1] border-t-[#ff4f00] rounded-full animate-spin mx-auto" />
          <p className="text-[14px] font-medium text-[#605d52]">Loading Agent Data…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[calc(100vh-84px)] flex items-center justify-center p-8 bg-[#fffefb]">
        <div className="text-center space-y-4 max-w-md bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-8">
          <div className="w-12 h-12 rounded-full bg-[#ff4f00]/12 text-[#ff4f00] mx-auto flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h2 className="text-[20px] font-bold text-[#201515]">Agent Not Found</h2>
          <p className="text-[14px] text-[#605d52]">{error}</p>
          <Link href="/admin" className="btn-secondary inline-flex">
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Admin Console</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#fffefb] text-[#201515] flex-1">
      <div className="max-w-5xl mx-auto px-6 sm:px-10 py-10 space-y-8">
        <div>
          <Link href="/admin" className="btn-outline-sm">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Governance</span>
          </Link>
        </div>

        <div className="space-y-1.5">
          <span className="eyebrow-uppercase text-[#ff4f00] block">Agent Publishing Studio</span>
          <h1 className="font-display text-[32px] sm:text-[40px] font-medium leading-tight text-[#201515]">
            Edit Agent: {name}
          </h1>
          <p className="text-[16px] text-[#605d52]">
            Update parameters, system prompt, or schema fields.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-8 space-y-6">
            <h2 className="text-[18px] font-bold text-[#201515] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#ff4f00]" />
              <span>Agent Specification</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-[14px] font-semibold text-[#201515] block">
                  Agent Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="dribbble-input"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[14px] font-semibold text-[#201515] block">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="dribbble-input cursor-pointer"
                >
                  <option value="Developer">Developer</option>
                  <option value="Data">Data &amp; Database</option>
                  <option value="Security">Security &amp; Audit</option>
                  <option value="Marketing">Marketing &amp; Copy</option>
                  <option value="General">General Automation</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[14px] font-semibold text-[#201515] block">
                Description *
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="dribbble-input"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[14px] font-semibold text-[#201515] block">
                System Instruction Prompt
              </label>
              <textarea
                rows={4}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                className="dribbble-textarea resize-y"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
              <div className="space-y-1.5">
                <label className="text-[14px] font-semibold text-[#201515] flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[#ff4f00] fill-[#ff4f00]" />
                  <span>Credit Cost Per Execution</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={creditCost}
                  onChange={(e) => setCreditCost(Number(e.target.value))}
                  className="dribbble-input"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[14px] font-semibold text-[#201515] block">Visibility</label>
                <div className="flex items-center gap-3 pt-3">
                  <label className="flex items-center gap-2 cursor-pointer text-[14px] font-medium text-[#201515]">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="w-4 h-4 accent-[#ff4f00] rounded"
                    />
                    <span>Active in Public Catalog</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#c5c0b1]">
              <div>
                <h2 className="text-[18px] font-bold text-[#201515] flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[#ff4f00]" />
                  <span>Input Schema Fields ({fields.length})</span>
                </h2>
                <p className="text-[14px] text-[#605d52] mt-0.5">
                  Defines the inputs the user supplies before executing this agent.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowAddField(true)}
                className="btn-outline-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Field</span>
              </button>
            </div>

            <div className="space-y-3">
              {fields.map((field, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-4 bg-[#fffefb] border border-[#c5c0b1] rounded-[12px] text-[14px]"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-bold text-[#201515]">
                      <span>{field.label}</span>
                      <span className="font-mono text-[12px] font-normal text-[#605d52]">
                        ({field.name})
                      </span>
                      {field.required && <span className="badge-pro-plus">Required</span>}
                    </div>
                    <p className="text-[12px] text-[#605d52]">Type: {field.type}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveField(idx)}
                    className="w-8 h-8 rounded-[6px] border border-[#ff4f00] bg-[#fffefb] text-[#ff4f00] inline-flex items-center justify-center hover:bg-[#ff4f00] hover:text-[#fffefb] transition-colors cursor-pointer"
                    title="Remove field"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {showAddField && (
              <div className="p-5 border border-[#ff4f00] bg-[#fffefb] rounded-[12px] space-y-4">
                <h3 className="eyebrow-uppercase text-[#201515]">Configure New Schema Field</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                  <div>
                    <label className="block font-semibold text-[#201515] mb-1">
                      Variable Name *
                    </label>
                    <input
                      type="text"
                      value={newFieldName}
                      onChange={(e) => setNewFieldName(e.target.value)}
                      placeholder="e.g. source_code"
                      className="dribbble-input h-[42px]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#201515] mb-1">Display Label</label>
                    <input
                      type="text"
                      value={newFieldLabel}
                      onChange={(e) => setNewFieldLabel(e.target.value)}
                      placeholder="e.g. Source Code"
                      className="dribbble-input h-[42px]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#201515] mb-1">Type</label>
                    <select
                      value={newFieldType}
                      onChange={(e) => setNewFieldType(e.target.value as SchemaField["type"])}
                      className="dribbble-input h-[42px] cursor-pointer"
                    >
                      <option value="text">Text (Short input)</option>
                      <option value="textarea">Textarea (Long multiline)</option>
                      <option value="select">Select (Dropdown options)</option>
                      <option value="number">Number</option>
                      <option value="boolean">Boolean (Checkbox toggle)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#201515] mb-1">Placeholder</label>
                    <input
                      type="text"
                      value={newFieldPlaceholder}
                      onChange={(e) => setNewFieldPlaceholder(e.target.value)}
                      placeholder="e.g. Paste here..."
                      className="dribbble-input h-[42px]"
                    />
                  </div>
                </div>

                {newFieldType === "select" && (
                  <div>
                    <label className="block text-[13px] font-semibold text-[#201515] mb-1">
                      Select Options (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={newFieldOptions}
                      onChange={(e) => setNewFieldOptions(e.target.value)}
                      placeholder="Option 1, Option 2, Option 3"
                      className="dribbble-input h-[42px]"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <label className="flex items-center gap-2 cursor-pointer text-[13px] font-semibold text-[#201515]">
                    <input
                      type="checkbox"
                      checked={newFieldRequired}
                      onChange={(e) => setNewFieldRequired(e.target.checked)}
                      className="w-4 h-4 accent-[#ff4f00] rounded"
                    />
                    <span>Mark as Required</span>
                  </label>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddField(false)}
                      className="btn-outline-sm"
                    >
                      Cancel
                    </button>
                    <button type="button" onClick={handleAddField} className="btn-continue">
                      Save Field
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Link href="/admin" className="btn-secondary">
              Cancel
            </Link>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Changes…</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
