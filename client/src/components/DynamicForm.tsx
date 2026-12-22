"use client";

import React, { useState } from "react";
import { SchemaField } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Loader2, AlertCircle, ArrowRight, Zap } from "lucide-react";
import Link from "next/link";

interface DynamicFormProps {
  fields: SchemaField[];
  creditCost: number;
  userBalance: number;
  onSubmit: (formData: Record<string, unknown>) => Promise<void>;
  isLoading?: boolean;
  initialValues?: Record<string, unknown>;
  onSavePreset?: (values: Record<string, unknown>) => void;
  prefillBanner?: React.ReactNode;
}

export default function DynamicForm({
  fields,
  creditCost,
  userBalance,
  onSubmit,
  isLoading = false,
  initialValues,
  onSavePreset,
  prefillBanner,
}: DynamicFormProps) {
  const [formData, setFormData] = useState<Record<string, unknown>>(() => {
    const initial: Record<string, unknown> = {};
    fields.forEach((f) => {
      if (initialValues && initialValues[f.name] !== undefined) {
        initial[f.name] = initialValues[f.name];
      } else if (f.defaultValue !== undefined) {
        initial[f.name] = f.defaultValue;
      } else if (f.type === "boolean") {
        initial[f.name] = false;
      } else if (f.type === "number") {
        initial[f.name] = 0;
      } else {
        initial[f.name] = "";
      }
    });
    return initial;
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const hasEnoughCredits = userBalance >= creditCost;

  const handleChange = (name: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    fields.forEach((f) => {
      if (f.required) {
        const val = formData[f.name];
        if (val === undefined || val === null || val === "") {
          errors[f.name] = `${f.label || f.name} is required`;
        }
      }
    });

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    if (!hasEnoughCredits) {
      return;
    }

    await onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {prefillBanner}

      {!hasEnoughCredits && (
        <div className="bg-[#f8f4f0] border border-[#ff4f00] rounded-[12px] p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#ff4f00] shrink-0 mt-0.5" />
          <div className="text-[14px]">
            <p className="font-bold text-[#201515]">Insufficient credits</p>
            <p className="text-[#605d52] mt-0.5">
              This agent requires {creditCost} credit{creditCost !== 1 ? "s" : ""}, and your current balance is {userBalance}.
            </p>
            <Link href="/credits" className="btn-outline-sm mt-3">
              <span>Top up credits</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      <div className="space-y-5">
        {fields.map((field) => {
          const value = formData[field.name];
          const error = formErrors[field.name];

          return (
            <div key={field.name} className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[14px] font-semibold text-[#201515]">
                  {field.label || field.name}
                  {field.required && <span className="text-[#ff4f00] ml-1">*</span>}
                </label>
                <span className="badge-pro">{field.type}</span>
              </div>

              {field.type === "text" && (
                <input
                  type="text"
                  value={(value as string) || ""}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  placeholder={field.placeholder || `Enter ${field.label || field.name}...`}
                  className={cn(
                    "dribbble-input",
                    error && "border-[#ff4f00]"
                  )}
                />
              )}

              {field.type === "textarea" && (
                <textarea
                  rows={5}
                  value={(value as string) || ""}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  placeholder={field.placeholder || `Enter ${field.label || field.name}...`}
                  className={cn(
                    "dribbble-textarea resize-y",
                    error && "border-[#ff4f00]"
                  )}
                />
              )}

              {field.type === "select" && (
                <select
                  value={(value as string) || ""}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  className={cn(
                    "dribbble-input cursor-pointer",
                    error && "border-[#ff4f00]"
                  )}
                >
                  <option value="" disabled>
                    Select an option...
                  </option>
                  {(field.options || []).map((opt) => (
                    <option key={opt} value={opt} className="bg-[#fffefb] text-[#201515]">
                      {opt}
                    </option>
                  ))}
                </select>
              )}

              {field.type === "number" && (
                <input
                  type="number"
                  value={value !== undefined ? Number(value) : 0}
                  onChange={(e) => handleChange(field.name, Number(e.target.value))}
                  placeholder={field.placeholder}
                  className={cn("dribbble-input", error && "border-[#ff4f00]")}
                />
              )}

              {field.type === "boolean" && (
                <label className="flex items-center gap-3 p-3.5 bg-[#fffefb] border border-[#c5c0b1] rounded-[6px] cursor-pointer hover:border-[#201515] transition-colors">
                  <input
                    type="checkbox"
                    checked={Boolean(value)}
                    onChange={(e) => handleChange(field.name, e.target.checked)}
                    className="w-4 h-4 accent-[#ff4f00] rounded"
                  />
                  <span className="text-[14px] text-[#201515]">
                    {field.placeholder || "Enable this setting"}
                  </span>
                </label>
              )}

              {error && <p className="text-[13px] font-medium text-[#ff4f00] mt-1">{error}</p>}
            </div>
          );
        })}
      </div>

      <div className="pt-5 border-t border-[#c5c0b1] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-[14px] text-[#605d52]">
          <span>Run cost:</span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#fffefb] border border-[#c5c0b1] text-[#201515] font-semibold text-[13px]">
            <Zap className="w-3.5 h-3.5 text-[#ff4f00] fill-[#ff4f00]" />
            {creditCost} credit{creditCost !== 1 ? "s" : ""}
          </span>
          <span>(Balance: {userBalance})</span>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {onSavePreset && (
            <button
              type="button"
              onClick={() => onSavePreset(formData)}
              className="btn-secondary flex-shrink-0"
            >
              Save preset
            </button>
          )}
          <button
            type="submit"
            disabled={!hasEnoughCredits || isLoading}
            className="btn-primary w-full sm:w-auto flex-1 sm:flex-none"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Queuing run…</span>
              </>
            ) : (
              <>
                <span>Execute agent</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
