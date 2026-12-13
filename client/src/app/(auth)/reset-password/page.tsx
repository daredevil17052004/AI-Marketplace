"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import BackgroundBeams from "@/components/BackgroundBeams";
import CardSpotlight from "@/components/CardSpotlight";
import { SparklesCore } from "@/components/ui";
import { resetPassword } from "@/lib/api";
import { Loader2, AlertCircle, ArrowRight, CheckCircle2, Lock } from "lucide-react";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Reset token is missing. Please request a new password reset link.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword(token, newPassword);
      setSuccess(true);
      setTimeout(() => {
        router.push("/login");
      }, 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset password.");
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="text-center space-y-4 py-2">
        <div className="w-12 h-12 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6 text-[#E11D48]" />
        </div>
        <h2 className="font-heading text-lg font-bold text-[#201515]">Invalid Reset Link</h2>
        <p className="text-xs text-[#5C524C]">
          No reset token was found in this URL. Request a fresh link to continue.
        </p>
        <Link
          href="/forgot-password"
          className="btn-zap-primary w-full py-3 text-xs font-bold inline-flex items-center justify-center gap-2"
        >
          <span>Request New Link</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  if (success) {
    return (
      <div className="text-center space-y-5 py-2">
        <div className="w-12 h-12 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-6 h-6 text-[#15803D]" />
        </div>
        <div className="space-y-2">
          <h2 className="font-heading text-lg font-bold text-[#201515]">Password Updated</h2>
          <p className="text-xs text-[#5C524C] leading-relaxed">
            Your password has been reset and all existing sessions have been signed out. Redirecting you to sign in…
          </p>
        </div>
        <Link
          href="/login"
          className="btn-zap-primary w-full py-3 text-xs font-bold inline-flex items-center justify-center gap-2"
        >
          <span>Go to Sign In</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="flex items-center gap-2.5 bg-[#FFF1F2] border border-[#FECDD3] rounded-xl px-4 py-3 text-xs text-[#BE123C]">
          <AlertCircle className="w-4 h-4 text-[#E11D48] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label htmlFor="new-password" className="block text-xs font-bold text-[#201515] mb-1.5">
          New Password
        </label>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#887E78]" />
          <input
            id="new-password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            required
            minLength={8}
            autoComplete="new-password"
            className="w-full bg-white border border-[#D5CBC0] text-[#201515] placeholder-[#9C9087] rounded-xl pl-10 pr-4 py-3 text-sm outline-none focus:border-[#FF4F00] focus:ring-2 focus:ring-[#FF4F00]/20 transition-all"
          />
        </div>
      </div>

      <div>
        <label htmlFor="confirm-password" className="block text-xs font-bold text-[#201515] mb-1.5">
          Confirm New Password
        </label>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#887E78]" />
          <input
            id="confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your new password"
            required
            minLength={8}
            autoComplete="new-password"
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
            <span>Updating Password…</span>
          </>
        ) : (
          <>
            <span>Reset Password</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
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
            Set New Password
          </h1>
          <p className="text-xs sm:text-sm text-[#5C524C]">
            Choose a strong password to secure your Novyra account
          </p>
        </div>

        <CardSpotlight className="p-8 shadow-sm rounded-3xl">
          <Suspense
            fallback={
              <div className="py-8 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#FF4F00]" />
              </div>
            }
          >
            <ResetPasswordForm />
          </Suspense>
        </CardSpotlight>

        <p className="text-center text-xs text-[#5C524C] mt-6">
          <Link href="/login" className="text-[#FF4F00] hover:underline font-bold transition-colors">
            Return to Sign In
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
