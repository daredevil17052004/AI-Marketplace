"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import { Loader2, AlertCircle, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(email, password);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid credentials.");
    } finally {
      setLoading(false);
    }
  }

  function handleDemoLogin() {
    setEmail("demo@example.com");
    setPassword("password123");
  }

  return (
    <div className="min-h-[calc(100vh-84px)] flex items-center justify-center px-6 py-14 bg-[#fffefb]">
      <div className="w-full max-w-[440px] space-y-8">
        <div className="space-y-2 text-center">
          <span className="eyebrow-uppercase text-[#ff4f00] block">Workspace Access</span>
          <h1 className="font-display text-[32px] font-medium leading-[36px] text-[#201515]">
            Sign in to <span className="text-[#ff4f00]">Novyra</span>
          </h1>
          <p className="text-[15px] text-[#605d52]">
            Access your specialized AI agents, run telemetry, and credit balance.
          </p>
        </div>

        {/* Auth Form Card (#f8f4f0 rounded-12px) */}
        <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {error && (
              <div className="flex items-start gap-2.5 bg-[#fffefb] border border-[#ff4f00] rounded-[12px] px-4 py-3 text-[13px] text-[#201515]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#ff4f00]" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="block text-[14px] font-semibold text-[#201515] mb-1.5">
                Email address
              </label>
              <input
                id="login-email"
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
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="block text-[14px] font-semibold text-[#201515]">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-[13px] font-semibold text-[#605d52] hover:text-[#ff4f00] transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                autoComplete="current-password"
                className="dribbble-input"
              />
            </div>

            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in…</span>
                </>
              ) : (
                <>
                  <span>Sign in</span>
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

            <GoogleAuthButton mode="signin" onError={(err) => setError(err)} />

            <div className="pt-4 border-t border-[#c5c0b1] space-y-2.5 text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#939084] block">
                Seeded Demo Account
              </span>
              <button
                type="button"
                onClick={handleDemoLogin}
                className="btn-outline-sm w-full justify-center"
              >
                Fill demo credentials (demo@example.com)
              </button>
            </div>
          </form>
        </div>

        <p className="text-center text-[14px] text-[#605d52]">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-[#201515] font-semibold hover:text-[#ff4f00] transition-colors">
            Sign up (100 free credits)
          </Link>
        </p>
      </div>
    </div>
  );
}
