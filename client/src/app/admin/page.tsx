"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Shield,
  Bot,
  Layers,
  Users,
  Plus,
  Trash2,
  Edit,
  Power,
  Zap,
  ArrowRight,
  AlertTriangle,
  Coins,
  UserCheck,
  UserX,
  Loader2,
} from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import { useAuth } from "@/contexts/AuthContext";
import {
  fetchAdminAgents,
  toggleAdminAgent,
  deleteAdminAgent,
  fetchAdminJobs,
  fetchAdminUsers,
  adjustAdminUserCredits,
  toggleAdminUserStatus,
  updateAdminUserRole,
  Agent,
  Job,
  UserSummary,
} from "@/lib/api";
import { formatDate, cn } from "@/lib/utils";

export default function AdminPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<"agents" | "jobs" | "users">("agents");

  const [agents, setAgents] = useState<Agent[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [agentToDelete, setAgentToDelete] = useState<Agent | null>(null);

  const [creditModalUser, setCreditModalUser] = useState<UserSummary | null>(null);
  const [creditAmount, setCreditAmount] = useState<number>(50);
  const [creditType, setCreditType] = useState<"grant" | "deduct">("grant");
  const [creditReason, setCreditReason] = useState<string>("");
  const [creditActionLoading, setCreditActionLoading] = useState(false);
  const [userActionLoadingId, setUserActionLoadingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleAdjustCredits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creditModalUser || !creditAmount || !creditReason.trim()) return;
    setCreditActionLoading(true);
    setActionError(null);
    try {
      const finalAmount = creditType === "grant" ? Math.abs(creditAmount) : -Math.abs(creditAmount);
      const res = await adjustAdminUserCredits(creditModalUser.id, finalAmount, creditReason.trim());
      setUsers((prev) =>
        prev.map((u) => (u.id === creditModalUser.id ? { ...u, creditsBalance: res.newBalance } : u))
      );
      setCreditModalUser(null);
      setCreditReason("");
      setCreditAmount(50);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to adjust credits");
    } finally {
      setCreditActionLoading(false);
    }
  };

  const handleToggleUserStatus = async (targetUser: UserSummary) => {
    setUserActionLoadingId(targetUser.id);
    try {
      const updated = await toggleAdminUserStatus(targetUser.id, !targetUser.isSuspended);
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, isSuspended: updated.isSuspended } : u))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update user status");
    } finally {
      setUserActionLoadingId(null);
    }
  };

  const handleRoleChange = async (targetUser: UserSummary, newRole: "user" | "admin") => {
    setUserActionLoadingId(targetUser.id);
    try {
      const updated = await updateAdminUserRole(targetUser.id, newRole);
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, role: updated.role } : u))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update user role");
    } finally {
      setUserActionLoadingId(null);
    }
  };

  useEffect(() => {
    if (authLoading || !user || user.role !== "admin") return;

    let ignore = false;
    Promise.all([fetchAdminAgents(), fetchAdminJobs(), fetchAdminUsers()])
      .then(([agentsData, jobsData, usersData]) => {
        if (!ignore) {
          setAgents(agentsData);
          setJobs(jobsData);
          setUsers(usersData);
          setLoading(false);
        }
      })
      .catch((e) => {
        console.error("Admin data load error:", e);
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [authLoading, user]);

  const handleToggle = async (id: string, currentStatus: boolean) => {
    try {
      await toggleAdminAgent(id, !currentStatus);
      setAgents((prev) =>
        prev.map((a) => (a.id === id ? { ...a, isActive: !currentStatus } : a))
      );
    } catch {
      alert("Failed to toggle agent status");
    }
  };

  const handleDelete = async () => {
    if (!agentToDelete) return;
    try {
      await deleteAdminAgent(agentToDelete.id);
      setAgents((prev) => prev.filter((a) => a.id !== agentToDelete.id));
      setAgentToDelete(null);
    } catch {
      alert("Failed to delete agent");
    }
  };

  if (authLoading || (user?.role === "admin" && loading)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#fffefb]">
        <div className="w-8 h-8 border-2 border-[#c5c0b1] border-t-[#ff4f00] rounded-full animate-spin" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-[calc(100vh-84px)] flex items-center justify-center p-4 bg-[#fffefb]">
        <div className="max-w-md w-full bg-[#f8f4f0] border border-[#c5c0b1] rounded-[12px] p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#ff4f00]/12 text-[#ff4f00] flex items-center justify-center mx-auto">
            <Shield className="w-5 h-5" />
          </div>
          <h2 className="text-[20px] font-bold text-[#201515]">Admin Access Required</h2>
          <p className="text-[14px] text-[#605d52]">
            You do not have administrative privileges to view or manage the Admin Studio.
          </p>
          <Link href="/agents" className="btn-primary inline-flex">
            <span>Back to Marketplace</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#fffefb] text-[#201515] flex-1">
      <div className="max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#c5c0b1]">
          <div className="space-y-1.5">
            <span className="eyebrow-uppercase text-[#ff4f00] block">Platform Governance</span>
            <h1 className="font-display text-[32px] sm:text-[40px] font-medium leading-tight text-[#201515]">
              Admin Studio
            </h1>
            <p className="text-[16px] text-[#605d52]">
              Manage published agents, inspect system-wide job executions, and audit user balances.
            </p>
          </div>

          <Link href="/admin/agents/new" className="btn-primary self-start sm:self-auto">
            <Plus className="w-4 h-4" />
            <span>Create New Agent</span>
          </Link>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#c5c0b1] pb-3">
          {(
            [
              { id: "agents", label: `Agents (${agents.length})`, icon: Bot },
              { id: "jobs", label: `All Jobs (${jobs.length})`, icon: Layers },
              { id: "users", label: `Users & Credits (${users.length})`, icon: Users },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={isActive ? "search-tab-active" : "search-tab-inactive"}
              >
                <Icon className={cn("w-4 h-4", isActive ? "text-[#ff4f00]" : "")} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Agents */}
        {activeTab === "agents" && (
          <div className="bg-[#fffefb] border border-[#c5c0b1] rounded-[12px] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[14px]">
                <thead>
                  <tr className="border-b border-[#c5c0b1] bg-[#f8f4f0] text-[12px] font-bold uppercase tracking-wider text-[#605d52]">
                    <th className="px-6 py-3.5">Agent Name</th>
                    <th className="px-6 py-3.5">Category</th>
                    <th className="px-6 py-3.5">Cost</th>
                    <th className="px-6 py-3.5">Inputs</th>
                    <th className="px-6 py-3.5">Active State</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#c5c0b1] text-[#201515]">
                  {agents.map((agent) => (
                    <tr key={agent.id} className="hover:bg-[#f8f4f0] transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-[#201515]">{agent.name}</div>
                        <div className="text-[12px] text-[#939084] font-mono">{agent.id}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="badge-pro">{agent.category || "General"}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#201515]">
                          <Zap className="w-3.5 h-3.5 text-[#ff4f00] fill-[#ff4f00]" />
                          {agent.creditCost} credits
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono text-[12px] text-[#605d52]">
                        {agent.inputSchema?.fields?.length || 0} fields
                      </td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() => handleToggle(agent.id, agent.isActive !== false)}
                          className={cn(
                            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer",
                            agent.isActive !== false
                              ? "bg-[#201515] text-[#fffefb]"
                              : "bg-[#f8f4f0] text-[#605d52] border border-[#c5c0b1]"
                          )}
                        >
                          <Power className="w-3 h-3" />
                          <span>{agent.isActive !== false ? "Active" : "Disabled"}</span>
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <Link
                          href={`/admin/agents/${agent.id}`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-[#c5c0b1] bg-[#fffefb] text-[#201515] hover:border-[#201515] transition-colors"
                          title="Edit Agent"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setAgentToDelete(agent)}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-[#ff4f00] bg-[#fffefb] text-[#ff4f00] hover:bg-[#ff4f00] hover:text-[#fffefb] transition-colors cursor-pointer"
                          title="Delete Agent"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: All Jobs */}
        {activeTab === "jobs" && (
          <div className="bg-[#fffefb] border border-[#c5c0b1] rounded-[12px] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[14px]">
                <thead>
                  <tr className="border-b border-[#c5c0b1] bg-[#f8f4f0] text-[12px] font-bold uppercase tracking-wider text-[#605d52]">
                    <th className="px-6 py-3.5">Job ID</th>
                    <th className="px-6 py-3.5">Agent</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Duration</th>
                    <th className="px-6 py-3.5">Created At</th>
                    <th className="px-6 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#c5c0b1] text-[#201515]">
                  {jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-[#f8f4f0] transition-colors">
                      <td className="px-6 py-4 font-mono text-[12px] text-[#605d52]">
                        #{job.id.slice(0, 8)}
                      </td>
                      <td className="px-6 py-4 font-semibold text-[#201515]">
                        {job.agentName || job.agentId}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={job.status} />
                      </td>
                      <td className="px-6 py-4 font-mono text-[12px] text-[#605d52]">
                        {job.durationMs ? `${job.durationMs}ms` : "—"}
                      </td>
                      <td className="px-6 py-4 text-[#605d52]">{formatDate(job.createdAt)}</td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          href={`/jobs/${job.id}`}
                          className="inline-flex items-center gap-1 text-[13px] text-[#ff4f00] hover:underline font-bold"
                        >
                          <span>Inspect</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Users */}
        {activeTab === "users" && (
          <div className="bg-[#fffefb] border border-[#c5c0b1] rounded-[12px] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[14px]">
                <thead>
                  <tr className="border-b border-[#c5c0b1] bg-[#f8f4f0] text-[12px] font-bold uppercase tracking-wider text-[#605d52]">
                    <th className="px-6 py-3.5">User Email</th>
                    <th className="px-6 py-3.5">Role</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Credits Balance</th>
                    <th className="px-6 py-3.5">Joined Date</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#c5c0b1] text-[#201515]">
                  {users.map((u) => {
                    const isSelf = u.id === user?.id;
                    const isLoading = userActionLoadingId === u.id;
                    return (
                      <tr key={u.id} className="hover:bg-[#f8f4f0] transition-colors">
                        <td className="px-6 py-4 font-semibold text-[#201515]">
                          <div className="flex items-center gap-2">
                            <span>{u.email}</span>
                            {isSelf && <span className="badge-pro">you</span>}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <select
                            value={u.role}
                            disabled={isSelf || isLoading}
                            onChange={(e) => handleRoleChange(u, e.target.value as "user" | "admin")}
                            className="select-dropdown h-[32px] px-3 text-[12px] font-bold uppercase disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            <option value="user">USER</option>
                            <option value="admin">ADMIN</option>
                          </select>
                        </td>
                        <td className="px-6 py-4">
                          {u.isSuspended ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ff4f00] text-[#fffefb]">
                              <UserX className="w-3 h-3" />
                              <span>Suspended</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#201515] text-[#fffefb]">
                              <UserCheck className="w-3 h-3" />
                              <span>Active</span>
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center gap-1 font-mono font-bold text-[#201515]">
                            <Zap className="w-3.5 h-3.5 text-[#ff4f00] fill-[#ff4f00]" />
                            {u.creditsBalance}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-[#605d52]">{formatDate(u.createdAt)}</td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setCreditModalUser(u);
                                setCreditAmount(50);
                                setCreditType("grant");
                                setCreditReason("");
                                setActionError(null);
                              }}
                              className="btn-outline-sm"
                            >
                              <Coins className="w-3.5 h-3.5 text-[#ff4f00]" />
                              <span>Adjust</span>
                            </button>

                            <button
                              type="button"
                              disabled={isSelf || isLoading}
                              onClick={() => handleToggleUserStatus(u)}
                              className={cn(
                                "h-[36px] px-3.5 text-[13px] font-bold rounded-[12px] border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",
                                u.isSuspended
                                  ? "border-[#201515] bg-[#201515] text-[#fffefb]"
                                  : "border-[#ff4f00] bg-[#fffefb] text-[#ff4f00] hover:bg-[#ff4f00] hover:text-[#fffefb]"
                              )}
                            >
                              {u.isSuspended ? "Reactivate" : "Suspend"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {agentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#201515]/50">
          <div className="w-full max-w-sm bg-[#fffefb] border border-[#201515] rounded-[12px] shadow-xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#ff4f00]/12 text-[#ff4f00] flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-[18px] font-bold text-[#201515]">Confirm Deletion</h3>
            </div>
            <p className="text-[14px] text-[#605d52] leading-relaxed">
              Are you sure you want to delete{" "}
              <strong className="text-[#201515]">{agentToDelete.name}</strong>? This action cannot
              be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAgentToDelete(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="btn-primary min-h-[40px] py-2 px-5"
              >
                Delete Agent
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Credit Adjustment Modal */}
      {creditModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#201515]/50">
          <div className="w-full max-w-md bg-[#fffefb] border border-[#201515] rounded-[12px] shadow-xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#c5c0b1]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#ff4f00]/12 text-[#ff4f00] flex items-center justify-center">
                  <Coins className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-[16px] font-bold text-[#201515]">Adjust User Credits</h3>
                  <p className="text-[12px] text-[#605d52]">{creditModalUser.email}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-[#939084] uppercase font-bold tracking-wider block">
                  Current Balance
                </span>
                <div className="inline-flex items-center gap-1 font-mono font-bold text-[14px] text-[#201515]">
                  <Zap className="w-3.5 h-3.5 text-[#ff4f00] fill-[#ff4f00]" />
                  {creditModalUser.creditsBalance}
                </div>
              </div>
            </div>

            {actionError && (
              <div className="bg-[#f8f4f0] border border-[#ff4f00] rounded-[12px] p-3 text-[13px] text-[#201515]">
                {actionError}
              </div>
            )}

            <form onSubmit={handleAdjustCredits} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#f8f4f0] rounded-[12px] border border-[#c5c0b1]">
                <button
                  type="button"
                  onClick={() => setCreditType("grant")}
                  className={cn(
                    "py-2 text-[13px] font-bold rounded-[8px] transition-all cursor-pointer",
                    creditType === "grant"
                      ? "bg-[#201515] text-[#fffefb]"
                      : "text-[#605d52] hover:text-[#201515]"
                  )}
                >
                  + Grant Credits
                </button>
                <button
                  type="button"
                  onClick={() => setCreditType("deduct")}
                  className={cn(
                    "py-2 text-[13px] font-bold rounded-[8px] transition-all cursor-pointer",
                    creditType === "deduct"
                      ? "bg-[#ff4f00] text-[#fffefb]"
                      : "text-[#605d52] hover:text-[#201515]"
                  )}
                >
                  - Deduct Credits
                </button>
              </div>

              <div>
                <label className="block text-[13px] font-bold text-[#201515] mb-1.5">Amount</label>
                <input
                  type="number"
                  min="1"
                  value={creditAmount}
                  onChange={(e) => setCreditAmount(Math.max(1, parseInt(e.target.value) || 0))}
                  className="dribbble-input font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-[13px] font-bold text-[#201515] mb-1.5">
                  Reason / Memo (Required for Audit Ledger)
                </label>
                <input
                  type="text"
                  value={creditReason}
                  onChange={(e) => setCreditReason(e.target.value)}
                  placeholder="e.g. Goodwill bonus, promotional tier, dispute refund"
                  className="dribbble-input"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreditModalUser(null);
                    setActionError(null);
                  }}
                  disabled={creditActionLoading}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creditActionLoading}
                  className={creditType === "deduct" ? "btn-primary min-h-[40px] py-2 px-5" : "btn-continue"}
                >
                  {creditActionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{creditType === "grant" ? "Grant Credits" : "Deduct Credits"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
