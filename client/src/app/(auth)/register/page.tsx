"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import { Loader2, AlertCircle, ArrowRight } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await register(email, password);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-84px)] flex items-center justify-center px-6 py-14 bg-[#fffefb]">
      <div className="w-full max-w-[440px] space-y-8">
        <div className="space-y-2.5 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f8f4f0] border border-[#c5c0b1]">
            <span className="px-2 py-0.5 rounded-full bg-[#ff4f00] text-[#fffefb] text-[10px] font-bold uppercase">
              FREE
            </span>
            <span className="text-[12px] font-semibold text-[#201515]">
              100 credits included on signup
            </span>
          </div>
          <h1 className="font-display text-[32px] font-medium leading-[36px] text-[#201515]">
            Create your account
          </h1>
          <p className="text-[15px] text-[#605d52]">
            Start running specialized AI agents immediately with complimentary credits.
          </p>
        </div>

        <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div className="flex items-start gap-2.5 bg-[#fffefb] border border-[#ff4f00] rounded-[12px] px-4 py-3 text-[13px] text-[#201515]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#ff4f00]" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="register-email" className="block text-[14px] font-semibold text-[#201515] mb-1.5">
                Work email address
              </label>
              <input
                id="register-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                required
                autoComplete="email"
                className="dribbble-input"
              />
            </div>

            <div>
              <label htmlFor="register-password" className="block text-[14px] font-semibold text-[#201515] mb-1.5">
                Password
              </label>
              <input
                id="register-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
                autoComplete="new-password"
                className="dribbble-input"
              />
            </div>

            <div>
              <label htmlFor="register-confirm" className="block text-[14px] font-semibold text-[#201515] mb-1.5">
                Confirm password
              </label>
              <input
                id="register-confirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repeat password"
                required
                autoComplete="new-password"
                className="dribbble-input"
              />
            </div>

            <button
              id="register-submit"
              type="submit"
              disabled={loading}
              className="btn-primary w-full mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating account…</span>
                </>
              ) : (
                <>
                  <span>Create account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-[#c5c0b1]" />
              <span className="flex-shrink mx-3 text-[11px] font-bold uppercase tracking-wider text-[#939084]">
                Or
              </span>
              <div className="flex-grow border-t border-[#c5c0b1]" />
            </div>

            <GoogleAuthButton mode="signup" onError={(err) => setError(err)} />
          </form>
        </div>

        <p className="text-center text-[14px] text-[#605d52]">
          Already have an account?{" "}
          <Link href="/login" className="text-[#201515] font-semibold hover:text-[#ff4f00] transition-colors">
            Sign in instead
          </Link>
        </p>
      </div>
    </div>
  );
}
