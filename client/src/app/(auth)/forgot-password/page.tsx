"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import BackgroundBeams from "@/components/BackgroundBeams";
import CardSpotlight from "@/components/CardSpotlight";
import { SparklesCore } from "@/components/ui";
import { requestPasswordReset } from "@/lib/api";
import { Loader2, AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Mail } from "lucide-react";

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
    <div className="relative min-h-[calc(100vh-4.5rem)] flex items-center justify-center px-4 py-12 bg-[#FFFDF9]">
      <BackgroundBeams />

      <div className="absolute inset-0 max-w-3xl mx-auto h-[400px] pointer-events-none opacity-40">
        <SparklesCore minSize={0.6} maxSize={1.8} particleDensity={20} particleColor="#FF4F00" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="text-center mb-8 space-y-2">
          <div className="inline-flex items-center justify-center mb-1">
            <span className="text-4xl font-extrabold text-[#FF4F00] leading-none select-none tracking-tighter mr-1">
              _
            </span>
            <span className="font-heading font-extrabold text-[#201515] text-2xl tracking-tight">
              Novy<span className="text-[#FF4F00]">ra</span>
            </span>
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#201515] tracking-tight">
            Reset Password
          </h1>
          <p className="text-xs sm:text-sm text-[#5C524C]">
            Enter your account email and we&apos;ll send you a reset link
          </p>
        </div>

        <CardSpotlight className="p-8 shadow-sm rounded-3xl">
          {submitted ? (
            <div className="text-center space-y-5 py-2">
              <div className="w-12 h-12 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6 text-[#15803D]" />
              </div>
              <div className="space-y-2">
                <h2 className="font-heading text-lg font-bold text-[#201515]">
                  Check Your Inbox
                </h2>
                <p className="text-xs text-[#5C524C] leading-relaxed">
                  If an account exists for <strong className="text-[#201515]">{email}</strong>, we&apos;ve sent a password reset link that expires in 1 hour.
                </p>
              </div>
              <div className="pt-2 space-y-2.5">
                <Link
                  href="/login"
                  className="btn-zap-primary w-full py-3 text-xs font-bold inline-flex items-center justify-center gap-2"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setEmail("");
                  }}
                  className="w-full py-2 text-xs font-semibold text-[#5C524C] hover:text-[#201515] cursor-pointer"
                >
                  Try another email address
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="flex items-center gap-2.5 bg-[#FFF1F2] border border-[#FECDD3] rounded-xl px-4 py-3 text-xs text-[#BE123C]">
                  <AlertCircle className="w-4 h-4 text-[#E11D48] shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label htmlFor="forgot-email" className="block text-xs font-bold text-[#201515] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#887E78]" />
                  <input
                    id="forgot-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    required
                    autoComplete="email"
                    className="w-full bg-white border border-[#D5CBC0] text-[#201515] placeholder-[#9C9087] rounded-xl pl-10 pr-4 py-3 text-sm outline-none focus:border-[#FF4F00] focus:ring-2 focus:ring-[#FF4F00]/20 transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-zap-primary w-full py-3.5 text-sm font-bold cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Sending Reset Link…</span>
                  </>
                ) : (
                  <>
                    <span>Send Reset Link</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </CardSpotlight>

        <p className="text-center text-xs text-[#5C524C] mt-6">
          Remembered your password?{" "}
          <Link href="/login" className="text-[#FF4F00] hover:underline font-bold transition-colors">
            Sign in instead
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
