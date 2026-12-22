import { getAccessToken, getRefreshToken, saveTokens, clearTokens, StoredUser } from "./auth";

const BACKEND_URL =
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  "https://ai-marketplace-backend-1.onrender.com";

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return `${BACKEND_URL.replace(/\/+$/, "")}/api`;
  }
  const configuredApi = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configuredApi && configuredApi !== "/api") {
    return configuredApi.replace(/\/+$/, "");
  }
  const runtimeBackend =
    document.documentElement.dataset.backendUrl?.trim() ||
    process.env.NEXT_PUBLIC_BACKEND_URL?.trim();
  if (runtimeBackend && runtimeBackend.startsWith("https://")) {
    return `${runtimeBackend.replace(/\/+$/, "")}/api`;
  }
  return configuredApi || "/api";
}

async function parseJsonSafely<T>(res: Response, url: string): Promise<T> {
  const text = await res.text();
  if (!text) {
    return undefined as T;
  }
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json") && text.trimStart().startsWith("<")) {
    throw new Error(
      `API returned HTML instead of JSON (HTTP ${res.status} from ${url}). The backend may be restarting or blocked by deployment protection.`
    );
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Invalid JSON response from ${url} (HTTP ${res.status}).`);
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SchemaField {
  name: string;
  label?: string;
  type: "text" | "number" | "boolean" | "textarea" | "select";
  required?: boolean;
  defaultValue?: string | number | boolean;
  options?: string[]; // for select
  placeholder?: string;
}

export interface InputSchema {
  fields: SchemaField[];
}

export interface Agent {
  id: string;
  name: string;
  description: string;
  systemPrompt?: string;
  creditCost: number;
  inputSchema?: InputSchema;
  category?: string;
  tags?: string[];
  isActive?: boolean;
  createdBy?: string;
  createdAt?: string;
}

export interface Job {
  id: string;
  userId?: string;
  userEmail?: string;
  agentId: string;
  agentName?: string;
  status: "pending" | "processing" | "completed" | "failed";
  inputPayload?: Record<string, unknown>;
  outputResult?: string | Record<string, unknown>;
  errorMessage?: string;
  createdAt?: string;
  completedAt?: string;
  durationMs?: number;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: StoredUser;
}

export interface CreditLedgerItem {
  id: string;
  amount: number;
  reason: string;
  jobId?: string | null;
  createdAt: string;
}

export interface UserSummary {
  id: string;
  email: string;
  role: "user" | "admin";
  isSuspended?: boolean;
  creditsBalance: number;
  createdAt: string;
}

export interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationInfo;
}

export interface FetchJobsParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  agentId?: string;
}

// ─── Request Helper with Auto-Refresh ──────────────────────────────────────────

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${path}`;
  const token = getAccessToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let res = await fetch(url, { ...options, headers });

  // Handle 401 Unauthorized → attempt token refresh
  if (res.status === 401 && !path.includes("/auth/")) {
    const refreshTokenVal = getRefreshToken();
    if (refreshTokenVal) {
      try {
        const refreshUrl = `${baseUrl}/auth/refresh`;
        const refreshRes = await fetch(refreshUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: refreshTokenVal }),
        });
        if (refreshRes.ok) {
          const data = await parseJsonSafely<{ accessToken?: string }>(refreshRes, refreshUrl);
          if (data?.accessToken) {
            saveTokens(data.accessToken, refreshTokenVal);
            headers["Authorization"] = `Bearer ${data.accessToken}`;
            res = await fetch(url, { ...options, headers });
          }
        } else {
          clearTokens();
        }
      } catch {
        clearTokens();
      }
    }
  }

  if (!res.ok) {
    let message = `HTTP ${res.status}: ${res.statusText}`;
    try {
      const body = await parseJsonSafely<{ error?: string; message?: string }>(res, url);
      if (body?.error) message = body.error;
      else if (body?.message) message = body.message;
    } catch (err) {
      if (err instanceof Error && err.message.startsWith("API returned HTML")) {
        message = err.message;
      }
    }
    throw new Error(message);
  }

  // 204 No Content — return undefined cast to T
  if (res.status === 204) return undefined as T;

  return parseJsonSafely<T>(res, url);
}

// ─── Agent Endpoints ──────────────────────────────────────────────────────────

export async function fetchAgents(): Promise<Agent[]> {
  return request<Agent[]>("/agents");
}

export async function fetchAgent(id: string): Promise<Agent> {
  return request<Agent>(`/agents/${id}`);
}

// ─── Job Endpoints ────────────────────────────────────────────────────────────

export async function fetchJobs(params?: FetchJobsParams): Promise<PaginatedResponse<Job>> {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.status && params.status !== "All") query.set("status", params.status.toLowerCase());
  if (params?.search && params.search.trim()) query.set("search", params.search.trim());
  if (params?.agentId) query.set("agentId", params.agentId);

  const qs = query.toString();
  const path = qs ? `/jobs?${qs}` : "/jobs";
  const res = await request<PaginatedResponse<Job> | Job[]>(path);

  // Backward compatibility fallback in case raw array is returned
  if (Array.isArray(res)) {
    return {
      data: res,
      pagination: { total: res.length, page: 1, limit: res.length || 15, totalPages: 1 },
    };
  }
  return {
    data: Array.isArray(res?.data) ? res.data : [],
    pagination: res?.pagination || { total: 0, page: 1, limit: 15, totalPages: 1 },
  };
}

export async function submitJob(agentId: string, inputPayload: Record<string, unknown>): Promise<{ id: string }> {
  return request<{ id: string }>("/jobs", {
    method: "POST",
    body: JSON.stringify({ agentId, inputPayload }),
  });
}

export async function fetchJob(jobId: string): Promise<Job> {
  return request<Job>(`/jobs/${jobId}`);
}

export async function cancelJob(jobId: string,): Promise<{success: boolean, message:string}> {
    return request<{ success: boolean, message: string }>
    (`/jobs/${jobId}/cancel`,{
      method:"POST",
    });
}

// ─── Credits Endpoints ────────────────────────────────────────────────────────

export async function fetchCreditBalance(): Promise<{ balance: number }> {
  return request<{ balance: number }>("/credits/balance");
}

export async function fetchCreditLedger(): Promise<CreditLedgerItem[]> {
  return request<CreditLedgerItem[]>("/credits/ledger");
}

export interface RazorpayOrderResponse {
  orderId: string;
  amount: number;
  currency: string;
  credits: number;
  keyId: string;
}

export async function createCreditOrder(credits: number): Promise<RazorpayOrderResponse> {
  return request<RazorpayOrderResponse>("/credits/order", {
    method: "POST",
    body: JSON.stringify({ credits }),
  });
}

export async function verifyCreditPayment(data: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  credits: number;
}): Promise<{ balance: number }> {
  return request<{ balance: number }>("/credits/verify", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// ─── Admin Endpoints ──────────────────────────────────────────────────────────

export async function fetchAdminAgents(): Promise<Agent[]> {
  return request<Agent[]>("/admin/agents");
}

export async function createAdminAgent(data: Partial<Agent>): Promise<Agent> {
  return request<Agent>("/admin/agents", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateAdminAgent(id: string, data: Partial<Agent>): Promise<Agent> {
  return request<Agent>(`/admin/agents/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function toggleAdminAgent(id: string, isActive: boolean): Promise<Agent> {
  return request<Agent>(`/admin/agents/${id}/toggle`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });
}

export async function deleteAdminAgent(id: string): Promise<{ success: boolean }> {
  return request<{ success: boolean }>(`/admin/agents/${id}`, {
    method: "DELETE",
  });
}

export async function fetchAdminJobs(): Promise<Job[]> {
  return request<Job[]>("/admin/jobs");
}

export async function fetchAdminUsers(): Promise<UserSummary[]> {
  return request<UserSummary[]>("/admin/users");
}

export async function adjustAdminUserCredits(
  userId: string,
  amount: number,
  reason: string
): Promise<{ success: boolean; newBalance: number; transactionId: string }> {
  return request<{ success: boolean; newBalance: number; transactionId: string }>(
    `/admin/users/${userId}/credits`,
    {
      method: "POST",
      body: JSON.stringify({ amount, reason }),
    }
  );
}

export async function toggleAdminUserStatus(
  userId: string,
  isSuspended: boolean
): Promise<UserSummary> {
  return request<UserSummary>(`/admin/users/${userId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ isSuspended }),
  });
}

export async function updateAdminUserRole(
  userId: string,
  role: "user" | "admin"
): Promise<UserSummary> {
  return request<UserSummary>(`/admin/users/${userId}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}

// ─── Auth Endpoints ───────────────────────────────────────────────────────────

export async function login(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function loginWithGoogle(idToken: string): Promise<AuthResponse> {
  return request<AuthResponse>("/auth/google", {
    method: "POST",
    body: JSON.stringify({ idToken }),
  });
}

export async function register(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function logout(): Promise<void> {
  try {
    await request<void>("/auth/logout", { method: "POST" });
  } catch {
    // ignore network errors on logout — tokens are cleared regardless
  } finally {
    clearTokens();
  }
}

export interface UserProfileData {
  id: string;
  email: string;
  role: "user" | "admin";
  createdAt: string;
  isGoogleUser: boolean;
}

export async function fetchUserProfile(): Promise<UserProfileData> {
  return request<UserProfileData>("/auth/me");
}

export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean; message: string }> {
  return request<{ success: boolean; message: string }>("/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function requestPasswordReset(
  email: string
): Promise<{ success: boolean; message: string }> {
  return request<{ success: boolean; message: string }>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(
  token: string,
  newPassword: string
): Promise<{ success: boolean; message: string }> {
  return request<{ success: boolean; message: string }>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, newPassword }),
  });
}

