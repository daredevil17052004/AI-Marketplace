"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Shield,
  Key,
  Zap,
  Layers,
  Copy,
  Check,
  Calendar,
  Mail,
  ArrowRight,
  Code2,
  Lock,
  LogOut,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
  Bot,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import StatusBadge from "@/components/StatusBadge";
import {
  fetchUserProfile,
  UserProfileData,
  changePassword,
  fetchJobs,
  Job,
  fetchCreditLedger,
  CreditLedgerItem,
  getApiBaseUrl,
} from "@/lib/api";
import { formatDate } from "@/lib/utils";

type ActiveTab = "overview" | "security" | "developer";

export default function ProfilePage() {
  const router = useRouter();
  const { user, accessToken, balance, logout, isLoading: authLoading } = useAuth();

  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [ledger, setLedger] = useState<CreditLedgerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");

  const [copiedId, setCopiedId] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);
  const [showToken, setShowToken] = useState(false);

  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [passLoading, setPassLoading] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);
  const [passSuccess, setPassSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }

    if (user) {
      async function loadUserData() {
        try {
          const [profData, jobsData, ledgerData] = await Promise.allSettled([
            fetchUserProfile(),
            fetchJobs(),
            fetchCreditLedger(),
          ]);

          if (profData.status === "fulfilled") {
            setProfile(profData.value);
          } else {
            setProfile({
              id: user!.id,
              email: user!.email,
              role: user!.role,
              createdAt: new Date().toISOString(),
              isGoogleUser: false,
            });
          }

          if (jobsData.status === "fulfilled") {
            setJobs(jobsData.value?.data || []);
          }
          if (ledgerData.status === "fulfilled") {
            setLedger(ledgerData.value);
          }
        } finally {
          setLoading(false);
        }
      }
      loadUserData();
    }
  }, [user, authLoading, router]);

  const copyToClipboard = (text: string, type: "id" | "token") => {
    navigator.clipboard.writeText(text);
    if (type === "id") {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } else {
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2000);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassSuccess(null);

    if (newPass !== confirmPass) {
      setPassError("New passwords do not match.");
      return;
    }
    if (newPass.length < 8) {
      setPassError("New password must be at least 8 characters long.");
      return;
    }

    setPassLoading(true);
    try {
      const res = await changePassword(currentPass, newPass);
      setPassSuccess(res.message || "Password updated successfully!");
      setCurrentPass("");
      setNewPass("");
      setConfirmPass("");
    } catch (err) {
      setPassError(err instanceof Error ? err.message : "Failed to change password.");
    } finally {
      setPassLoading(false);
    }
  };

  if (authLoading || (loading && !profile)) {
    return (
      <div className="min-h-[calc(100vh-84px)] flex items-center justify-center bg-[#fffefb]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-[#ff4f00] animate-spin" />
          <p className="text-[14px] font-medium text-[#605d52]">Loading your profile…</p>
        </div>
      </div>
    );
  }

  const initial = profile?.email ? profile.email[0].toUpperCase() : "U";
  const totalJobs = jobs.length;
  const completedJobs = jobs.filter((j) => j.status === "completed").length;
  const successRate = totalJobs > 0 ? Math.round((completedJobs / totalJobs) * 100) : 100;
  const totalSpent = ledger
    .filter((tx) => tx.amount < 0)
    .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
  const apiBase = getApiBaseUrl();

  return (
    <div className="bg-[#fffefb] text-[#201515] flex-1">
      <div className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-[13px] text-[#605d52]">
          <Link href="/dashboard" className="hover:text-[#ff4f00] transition-colors">
            Workspace
          </Link>
          <span>/</span>
          <span className="text-[#201515] font-semibold">Profile &amp; Account</span>
        </div>

        {/* Hero Profile Banner */}
        <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-5">
              <div className="relative shrink-0">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#201515] text-[#fffefb] flex items-center justify-center font-display font-medium text-[36px]">
                  {initial}
                </div>
                <div
                  className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#fffefb] border border-[#201515] flex items-center justify-center"
                  title={profile?.role === "admin" ? "Administrator" : "Operator"}
                >
                  <Shield className="w-3.5 h-3.5 text-[#ff4f00]" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-[28px] sm:text-[32px] font-medium text-[#201515]">
                    {profile?.email.split("@")[0]}
                  </h1>
                  <span className={profile?.role === "admin" ? "badge-pro-plus" : "badge-pro"}>
                    {profile?.role === "admin" ? "ADMIN" : "PRO"}
                  </span>
                  {profile?.isGoogleUser && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#fffefb] text-[#201515] border border-[#c5c0b1] inline-flex items-center gap-1.5">
                      <svg className="w-3 h-3" viewBox="0 0 24 24">
                        <path
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          fill="#4285F4"
                        />
                        <path
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          fill="#34A853"
                        />
                        <path
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                          fill="#FBBC05"
                        />
                        <path
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                          fill="#EA4335"
                        />
                      </svg>
                      Google Verified
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4 text-[14px] text-[#605d52]">
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    {profile?.email}
                  </span>
                  <span className="hidden sm:inline text-[#c5c0b1]">•</span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Joined {profile?.createdAt ? formatDate(profile.createdAt) : "Recently"}
                  </span>
                </div>

                <div className="pt-1 flex items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[#fffefb] border border-[#c5c0b1] text-[12px] font-mono text-[#201515]">
                    <span className="text-[#939084]">UID:</span>
                    <span>{profile?.id}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(profile?.id || "", "id")}
                    className="w-7 h-7 rounded-[6px] border border-[#c5c0b1] bg-[#fffefb] inline-flex items-center justify-center text-[#605d52] hover:text-[#201515] cursor-pointer"
                    title="Copy Account ID"
                  >
                    {copiedId ? (
                      <Check className="w-3.5 h-3.5 text-[#ff4f00]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 self-start md:self-center">
              <Link href="/credits" className="btn-primary min-h-[42px] py-2 px-5 text-[14px]">
                <Zap className="w-3.5 h-3.5" />
                <span>Top Up Credits</span>
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                className="w-[42px] h-[42px] rounded-[12px] border border-[#201515] bg-[#fffefb] text-[#201515] hover:bg-[#201515] hover:text-[#fffefb] inline-flex items-center justify-center transition-colors cursor-pointer"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-5 space-y-2">
            <div className="flex items-center justify-between text-[13px] text-[#605d52]">
              <span className="font-semibold">Credit Balance</span>
              <span className="w-7 h-7 rounded-full bg-[#ff4f00]/12 text-[#ff4f00] flex items-center justify-center">
                <Zap className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="font-display text-[32px] font-medium text-[#201515]">{balance}</div>
            <Link
              href="/credits"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#ff4f00] hover:underline"
            >
              Manage credits <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-5 space-y-2">
            <div className="flex items-center justify-between text-[13px] text-[#605d52]">
              <span className="font-semibold">Jobs Dispatched</span>
              <span className="w-7 h-7 rounded-full bg-[#fffefb] border border-[#c5c0b1] text-[#201515] flex items-center justify-center">
                <Layers className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="font-display text-[32px] font-medium text-[#201515]">{totalJobs}</div>
            <Link
              href="/jobs"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#201515] hover:text-[#ff4f00]"
            >
              View job logs <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-5 space-y-2">
            <div className="flex items-center justify-between text-[13px] text-[#605d52]">
              <span className="font-semibold">Success Rate</span>
              <span className="w-7 h-7 rounded-full bg-[#fffefb] border border-[#c5c0b1] text-[#ff4f00] flex items-center justify-center">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="font-display text-[32px] font-medium text-[#201515]">{successRate}%</div>
            <span className="text-[12px] text-[#605d52]">
              {completedJobs} completed / {totalJobs} total
            </span>
          </div>

          <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-5 space-y-2">
            <div className="flex items-center justify-between text-[13px] text-[#605d52]">
              <span className="font-semibold">Credits Consumed</span>
              <span className="w-7 h-7 rounded-full bg-[#fffefb] border border-[#c5c0b1] text-[#201515] flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="font-display text-[32px] font-medium text-[#201515]">{totalSpent}</div>
            <span className="text-[12px] text-[#605d52]">Autonomous execution usage</span>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2 border-b border-[#c5c0b1] pb-3">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={activeTab === "overview" ? "search-tab-active" : "search-tab-inactive"}
            >
              Activity &amp; Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("security")}
              className={activeTab === "security" ? "search-tab-active" : "search-tab-inactive"}
            >
              Security &amp; Authentication
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("developer")}
              className={activeTab === "developer" ? "search-tab-active" : "search-tab-inactive"}
            >
              Developer &amp; API
            </button>
          </div>

          {activeTab === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-7 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-[20px] font-bold text-[#201515]">
                      Recent Autonomous Runs
                    </h2>
                    <p className="text-[14px] text-[#605d52]">
                      Your most recently executed agent jobs
                    </p>
                  </div>
                  <Link
                    href="/jobs"
                    className="text-[13px] font-semibold text-[#ff4f00] hover:underline flex items-center gap-1"
                  >
                    View all <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {jobs.length === 0 ? (
                  <div className="py-12 text-center space-y-3 bg-[#fffefb] rounded-[12px] border border-[#c5c0b1]">
                    <Bot className="w-10 h-10 text-[#939084] mx-auto" />
                    <p className="text-[14px] text-[#605d52]">No jobs have been executed yet.</p>
                    <Link href="/agents" className="btn-primary inline-flex">
                      Browse Agents
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-[#c5c0b1] bg-[#fffefb] rounded-[12px] border border-[#c5c0b1] px-4">
                    {jobs.slice(0, 5).map((job) => (
                      <div key={job.id} className="py-3.5 flex items-center justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[15px] text-[#201515] truncate">
                              {job.agentName || "AI Agent"}
                            </span>
                            <StatusBadge status={job.status} />
                          </div>
                          <p className="text-[12px] text-[#605d52]">
                            Job ID: {job.id.slice(0, 8)} • {formatDate(job.createdAt)}
                          </p>
                        </div>
                        <Link
                          href={`/jobs/${job.id}`}
                          className="text-[13px] font-semibold text-[#201515] hover:text-[#ff4f00] shrink-0"
                        >
                          Details →
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-6">
                {/* Polarity-Flipped Featured Card (#201515 bg, #fffefb text, #ff4f00 CTA) */}
                <div className="bg-[#201515] text-[#fffefb] rounded-[12px] p-6 space-y-3">
                  <div className="flex items-center gap-2 text-[#ff4f00]">
                    <Zap className="w-4 h-4 fill-[#ff4f00]" />
                    <span className="text-[11px] font-bold uppercase tracking-wider">
                      Fast Execution
                    </span>
                  </div>
                  <h3 className="text-[20px] font-bold text-[#fffefb]">
                    Unlimited Autonomous Runs
                  </h3>
                  <p className="text-[14px] text-[#c5c0b1] leading-relaxed">
                    Top up credits anytime to scale your background BullMQ workers with instant
                    ledger settlement.
                  </p>
                  <Link href="/credits" className="btn-primary min-h-[40px] py-2 px-4 text-[14px] mt-2">
                    Purchase Credits
                  </Link>
                </div>

                <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 space-y-3">
                  <h3 className="text-[16px] font-bold text-[#201515]">Role Privileges</h3>
                  <div className="space-y-2.5 text-[14px] text-[#36342e]">
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#ff4f00]" />
                      <span>Execute marketplace agents</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#ff4f00]" />
                      <span>Real-time WebSocket event streaming</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#ff4f00]" />
                      <span>Full credit ledger &amp; execution audit</span>
                    </div>
                    {profile?.role === "admin" && (
                      <div className="flex items-center gap-2 font-semibold text-[#201515]">
                        <Shield className="w-4 h-4 text-[#ff4f00]" />
                        <span>Admin Agent Management &amp; Studio</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-8 space-y-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[#201515]">
                    <Key className="w-4 h-4 text-[#ff4f00]" />
                    <h2 className="text-[20px] font-bold">Password &amp; Authentication</h2>
                  </div>
                  <p className="text-[14px] text-[#605d52]">
                    Update your login password or verify your OAuth security status.
                  </p>
                </div>

                {profile?.isGoogleUser ? (
                  <div className="p-5 rounded-[12px] bg-[#fffefb] border border-[#c5c0b1] space-y-2.5">
                    <div className="flex items-center gap-2 text-[#201515] font-bold text-[14px]">
                      <Shield className="w-4 h-4 text-[#ff4f00]" />
                      <span>Google OAuth Managed Account</span>
                    </div>
                    <p className="text-[14px] text-[#605d52] leading-relaxed">
                      This account signs in with Google Identity Services. Password management is
                      handled securely through your Google Account.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handlePasswordChange} className="space-y-4">
                    {passError && (
                      <div className="flex items-center gap-2 p-3 bg-[#fffefb] border border-[#ff4f00] text-[#201515] text-[13px] rounded-[12px]">
                        <AlertCircle className="w-4 h-4 shrink-0 text-[#ff4f00]" />
                        <span>{passError}</span>
                      </div>
                    )}

                    {passSuccess && (
                      <div className="flex items-center gap-2 p-3 bg-[#fffefb] border border-[#201515] text-[#201515] text-[13px] rounded-[12px]">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-[#ff4f00]" />
                        <span>{passSuccess}</span>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="text-[14px] font-semibold text-[#201515] block">
                        Current Password
                      </label>
                      <input
                        type="password"
                        required
                        value={currentPass}
                        onChange={(e) => setCurrentPass(e.target.value)}
                        placeholder="••••••••"
                        className="dribbble-input"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[14px] font-semibold text-[#201515] block">
                        New Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        placeholder="At least 8 characters"
                        className="dribbble-input"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[14px] font-semibold text-[#201515] block">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={confirmPass}
                        onChange={(e) => setConfirmPass(e.target.value)}
                        placeholder="Repeat new password"
                        className="dribbble-input"
                      />
                    </div>

                    <button type="submit" disabled={passLoading} className="btn-primary">
                      {passLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Save Password</span>
                    </button>
                  </form>
                )}
              </div>

              <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-8 space-y-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[#201515]">
                    <Lock className="w-4 h-4 text-[#ff4f00]" />
                    <h2 className="text-[20px] font-bold">Session &amp; Active Credentials</h2>
                  </div>
                  <p className="text-[14px] text-[#605d52]">
                    Your current web session state and device security.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="p-4 rounded-[12px] bg-[#fffefb] border border-[#c5c0b1] space-y-2">
                    <div className="flex items-center justify-between text-[14px] font-bold text-[#201515]">
                      <span>Current Session</span>
                      <span className="text-[11px] font-bold text-[#fffefb] bg-[#201515] px-2.5 py-0.5 rounded-full">
                        Active Now
                      </span>
                    </div>
                    <p className="text-[14px] text-[#605d52]">
                      Authenticated as{" "}
                      <span className="font-semibold text-[#201515]">{profile?.email}</span> via JWT
                      Bearer tokens.
                    </p>
                  </div>

                  <div className="p-4 rounded-[12px] bg-[#fffefb] border border-[#c5c0b1] space-y-2">
                    <span className="text-[14px] font-bold text-[#201515]">
                      Token Invalidation &amp; Refresh
                    </span>
                    <p className="text-[14px] text-[#605d52] leading-relaxed">
                      Logging out revokes your current refresh token in PostgreSQL and clears stored
                      credentials on this browser.
                    </p>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => logout()}
                    className="btn-secondary w-full border-[#ff4f00] text-[#ff4f00] hover:bg-[#ff4f00] hover:text-[#fffefb]"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out From Device</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "developer" && (
            <div className="bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-6 sm:p-8 space-y-6">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[#201515]">
                  <Code2 className="w-4 h-4 text-[#ff4f00]" />
                  <h2 className="text-[20px] font-bold">Developer API Access</h2>
                </div>
                <p className="text-[14px] text-[#605d52]">
                  Interact with Novyra programmatically using your authenticated JWT bearer token.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-[14px] font-semibold text-[#201515] flex items-center justify-between">
                  <span>Current Access Token (JWT Bearer)</span>
                  <button
                    type="button"
                    onClick={() => setShowToken(!showToken)}
                    className="text-[13px] font-semibold text-[#ff4f00] hover:underline cursor-pointer"
                  >
                    {showToken ? "Mask Token" : "Reveal Token"}
                  </button>
                </label>
                <div className="relative">
                  <input
                    type={showToken ? "text" : "password"}
                    readOnly
                    value={accessToken || "No active access token"}
                    className="dribbble-input font-mono text-[13px] pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => copyToClipboard(accessToken || "", "token")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-[6px] hover:bg-[#f8f4f0] inline-flex items-center justify-center text-[#605d52] hover:text-[#201515] cursor-pointer"
                    title="Copy JWT Token"
                  >
                    {copiedToken ? (
                      <Check className="w-4 h-4 text-[#ff4f00]" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <p className="text-[13px] text-[#605d52]">
                  Attach in HTTP headers:{" "}
                  <code className="code-chip">Authorization: Bearer &lt;token&gt;</code>
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-[14px] font-semibold text-[#201515] block">
                  cURL Example: Fetch Available Agents
                </label>
                <div className="p-4 rounded-[12px] bg-[#201515] text-[#fffefb] font-mono text-[13px] overflow-x-auto leading-relaxed">
                  <code>
                    curl -X GET {apiBase}/agents \<br />
                    &nbsp;&nbsp;-H &quot;Authorization: Bearer{" "}
                    {accessToken ? `${accessToken.slice(0, 16)}...` : "&lt;token&gt;"}&quot; \<br />
                    &nbsp;&nbsp;-H &quot;Content-Type: application/json&quot;
                  </code>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[14px] font-semibold text-[#201515] block">
                  cURL Example: Dispatch Job
                </label>
                <div className="p-4 rounded-[12px] bg-[#201515] text-[#fffefb] font-mono text-[13px] overflow-x-auto leading-relaxed">
                  <code>
                    curl -X POST {apiBase}/jobs \<br />
                    &nbsp;&nbsp;-H &quot;Authorization: Bearer{" "}
                    {accessToken ? `${accessToken.slice(0, 16)}...` : "&lt;token&gt;"}&quot; \<br />
                    &nbsp;&nbsp;-H &quot;Content-Type: application/json&quot; \<br />
                    &nbsp;&nbsp;-d &apos;&#123;&quot;agentId&quot;: &quot;&lt;agent_id&gt;&quot;, &quot;inputPayload&quot;: &#123;&quot;text&quot;: &quot;Hello world&quot;&#125;&#125;&apos;
                  </code>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
