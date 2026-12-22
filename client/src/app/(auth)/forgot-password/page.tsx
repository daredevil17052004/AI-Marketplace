"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/lib/api";
import { Loader2, AlertCircle, ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await requestPasswordReset(email);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process request.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-84px)] flex items-center justify-center px-6 py-14 bg-[#fffefb]">
      <div className="w-full max-w-[440px] space-y-8">
        <div className="space-y-2 text-center">
          <span className="eyebrow-uppercase text-[#ff4f00] block">Account Recovery</span>
          <h1 className="font-display text-[32px] font-medium leading-[36px] text-[#201515]">
            Reset password
          </h1>
          <p className="text-[15px] text-[#605d52]">
            Enter your account email and we&apos;ll send a time-limited reset link.
          </p>
        </div>

        <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-8">
          {submitted ? (
            <div className="space-y-5">
              <div className="flex items-center gap-2.5 text-[#201515]">
                <div className="w-8 h-8 rounded-full bg-[#ff4f00]/12 text-[#ff4f00] flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <h2 className="text-[18px] font-bold">Check your inbox</h2>
              </div>
              <p className="text-[15px] leading-[22px] text-[#605d52]">
                If an account exists for <strong className="text-[#201515]">{email}</strong>, a password
                reset link expiring in 1 hour has been sent.
              </p>
              <div className="pt-2 space-y-2.5">
                <Link href="/login" className="btn-primary w-full">
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to sign in</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setEmail("");
                  }}
                  className="btn-secondary w-full"
                >
                  Try another email address
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="flex items-start gap-2.5 bg-[#fffefb] border border-[#ff4f00] rounded-[12px] px-4 py-3 text-[13px] text-[#201515]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#ff4f00]" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label htmlFor="forgot-email" className="block text-[14px] font-semibold text-[#201515] mb-1.5">
                  Email address
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  required
                  autoComplete="email"
                  className="dribbble-input"
                />
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending reset link…</span>
                  </>
                ) : (
                  <>
                    <span>Send reset link</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-[14px] text-[#605d52]">
          Remembered your password?{" "}
          <Link href="/login" className="text-[#201515] font-semibold hover:text-[#ff4f00] transition-colors">
            Sign in instead
          </Link>
        </p>
      </div>
    </div>
  );
}
