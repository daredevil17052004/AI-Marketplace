"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { resetPassword } from "@/lib/api";
import { Loader2, AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";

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
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-[#ea4c89]">
          <AlertCircle className="w-5 h-5" />
          <h2 className="text-[18px] font-bold text-[#0d0c22]">Invalid reset link</h2>
        </div>
        <p className="text-[14px] text-[#524b63]">
          No reset token was found in this URL. Request a fresh link to continue.
        </p>
        <Link href="/forgot-password" className="btn-primary w-full">
          <span>Request new link</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  if (success) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-[#0d0c22]">
          <div className="w-8 h-8 rounded-full bg-[#fdedf3] text-[#ea4c89] flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <h2 className="text-[18px] font-bold">Password updated</h2>
        </div>
        <p className="text-[14px] text-[#524b63]">
          Your password has been reset and existing sessions were revoked. Redirecting to sign in…
        </p>
        <Link href="/login" className="btn-primary w-full">
          <span>Go to sign in</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="flex items-start gap-2.5 bg-[#fdedf3] border border-[#f9ccdd] rounded-[12px] px-4 py-3 text-[13px] text-[#0d0c22]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#ea4c89]" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label htmlFor="new-password" className="block text-[13px] font-semibold text-[#0d0c22] mb-1.5">
          New password
        </label>
        <input
          id="new-password"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Minimum 8 characters"
          required
          minLength={8}
          autoComplete="new-password"
          className="dribbble-input"
        />
      </div>

      <div>
        <label htmlFor="confirm-password" className="block text-[13px] font-semibold text-[#0d0c22] mb-1.5">
          Confirm new password
        </label>
        <input
          id="confirm-password"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter your new password"
          required
          minLength={8}
          autoComplete="new-password"
          className="dribbble-input"
        />
      </div>

      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Updating password…</span>
          </>
        ) : (
          <>
            <span>Reset password</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-[calc(100vh-84px)] flex items-center justify-center px-6 py-14 bg-[#ffffff]">
      <div className="w-full max-w-[440px] space-y-8">
        <div className="space-y-2 text-center">
          <h1 className="text-[28px] sm:text-[32px] font-bold leading-tight text-[#0d0c22]">
            Set new password
          </h1>
          <p className="text-[14px] text-[#6e6d7a]">
            Choose a strong password for your Novyra workspace account.
          </p>
        </div>

        <div className="story-card border border-[#e7e7e9] p-7 sm:p-8">
          <Suspense
            fallback={
              <div className="flex items-center justify-center py-8 text-[#6e6d7a]">
                <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#ea4c89]" />
                <span className="text-[14px]">Loading…</span>
              </div>
            }
          >
            <ResetPasswordForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
