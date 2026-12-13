import { describe, it, expect, beforeAll, afterAll } from "vitest";
import WebSocket from "ws";

const BASE_URL = process.env.API_URL || "http://localhost:4000";
const WS_URL = BASE_URL.replace(/^http/, "ws");

describe("Novyra Platform — Comprehensive End-to-End (E2E) Test Suite", () => {
  let userToken: string;
  let userRefreshToken: string;
  let userId: string;
  let userEmail: string;
  const userPassword = "Password123!";

  let adminToken: string;
  let sampleAgent: any;
  let createdJobId: string;
  let createdCustomAgentId: string;

  beforeAll(async () => {
    // Check that backend service is responsive
    const res = await fetch(`${BASE_URL}/health`);
    expect(res.status).toBe(200);
  });

  describe("1. System Health & Infrastructure", () => {
    it("GET /health responds with 200 and healthy status", async () => {
      const res = await fetch(`${BASE_URL}/health`);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toEqual({ ok: true });
    });
  });

  describe("2. Authentication & Authorization Lifecycle", () => {
    it("POST /api/auth/register creates a new user and returns tokens with 100 bonus credits", async () => {
      userEmail = `novyra-e2e-${Date.now()}@example.com`;

      const res = await fetch(`${BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, password: userPassword }),
      });

      expect(res.status).toBe(201);
      const data = await res.json();

      expect(data).toHaveProperty("accessToken");
      expect(data).toHaveProperty("refreshToken");
      expect(data.user).toBeDefined();
      expect(data.user.email).toBe(userEmail.toLowerCase());
      expect(data.user.role).toBe("user");

      userToken = data.accessToken;
      userRefreshToken = data.refreshToken;
      userId = data.user.id;
    });

    it("POST /api/auth/register rejects duplicate email with 409 Conflict", async () => {
      const res = await fetch(`${BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, password: userPassword }),
      });

      expect(res.status).toBe(409);
      const data = await res.json();
      expect(data.error).toMatch(/already registered/i);
    });

    it("POST /api/auth/login succeeds with valid credentials", async () => {
      const res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, password: userPassword }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.accessToken).toBeDefined();
      expect(data.refreshToken).toBeDefined();
      expect(data.user.id).toBe(userId);
      // Update refreshToken to latest rotated token
      userRefreshToken = data.refreshToken;
    });

    it("POST /api/auth/login rejects invalid credentials with 401 Unauthorized", async () => {
      const res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, password: "wrong-password" }),
      });

      expect(res.status).toBe(401);
    });

    it("POST /api/auth/refresh returns a fresh access token", async () => {
      const res = await fetch(`${BASE_URL}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: userRefreshToken }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.accessToken).toBeDefined();
      expect(typeof data.accessToken).toBe("string");
    });

    it("GET /api/auth/me returns the authenticated user profile", async () => {
      const res = await fetch(`${BASE_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.id).toBe(userId);
      expect(data.email).toBe(userEmail.toLowerCase());
      expect(data.role).toBe("user");
    });

    it("GET /api/auth/me rejects requests without token with 401", async () => {
      const res = await fetch(`${BASE_URL}/api/auth/me`);
      expect(res.status).toBe(401);
    });

    it("POST /api/auth/forgot-password returns 200 for both registered and unregistered emails", async () => {
      const res1 = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail }),
      });
      expect(res1.status).toBe(200);

      const res2 = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "nonexistent-e2e@example.com" }),
      });
      expect(res2.status).toBe(200);
    });

    it("POST /api/auth/reset-password rejects invalid reset token with 400", async () => {
      const res = await fetch(`${BASE_URL}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: "invalid-token-12345",
          newPassword: "NewPassword123!",
        }),
      });
      expect(res.status).toBe(400);
    });
  });

  describe("3. Credits & Ledger Verification", () => {
    it("GET /api/credits/balance starts with initial 100 signup credits", async () => {
      const res = await fetch(`${BASE_URL}/api/credits/balance`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(Number(data.balance)).toBe(100);
    });

    it("GET /api/credits/ledger records signup bonus transaction", async () => {
      const res = await fetch(`${BASE_URL}/api/credits/ledger`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });

      expect(res.status).toBe(200);
      const ledger = await res.json();
      expect(Array.isArray(ledger)).toBe(true);
      expect(ledger.length).toBeGreaterThanOrEqual(1);

      const signupEntry = ledger.find((e: any) => e.reason === "signup_bonus");
      expect(signupEntry).toBeDefined();
      expect(signupEntry.amount).toBe(100);
    });

    it("POST /api/credits/order creates a Razorpay payment order", async () => {
      const res = await fetch(`${BASE_URL}/api/credits/order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ credits: 50 }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toHaveProperty("orderId");
      expect(data).toHaveProperty("amount");
      expect(data.currency).toBe("INR");
    });
  });

  describe("4. Agents Catalog & Discovery", () => {
    it("GET /api/agents lists active agents in the marketplace", async () => {
      const res = await fetch(`${BASE_URL}/api/agents`);
      expect(res.status).toBe(200);
      const agents = await res.json();
      expect(Array.isArray(agents)).toBe(true);
      expect(agents.length).toBeGreaterThan(0);

      sampleAgent = agents[0];
      expect(sampleAgent).toHaveProperty("id");
      expect(sampleAgent).toHaveProperty("name");
      expect(sampleAgent).toHaveProperty("description");
      expect(sampleAgent).toHaveProperty("creditCost");
      expect(sampleAgent).toHaveProperty("inputSchema");
    });

    it("GET /api/agents/:id retrieves single agent details", async () => {
      expect(sampleAgent).toBeDefined();
      const res = await fetch(`${BASE_URL}/api/agents/${sampleAgent.id}`);
      expect(res.status).toBe(200);
      const agent = await res.json();
      expect(agent.id).toBe(sampleAgent.id);
      expect(agent.name).toBe(sampleAgent.name);
    });

    it("GET /api/agents/:id with invalid ID returns 404", async () => {
      const res = await fetch(`${BASE_URL}/api/agents/00000000-0000-0000-0000-000000000000`);
      expect(res.status).toBe(404);
    });
  });

  describe("5. Job Submission, Queuing & Credit Deductions", () => {
    it("POST /api/jobs queues a job and deducts credits atomically", async () => {
      const res = await fetch(`${BASE_URL}/api/jobs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          agentId: sampleAgent.id,
          inputPayload: {
            text: "E2E Test Input Content for Novyra Agent Platform",
            language: "TypeScript",
            code: "const sum = (a, b) => a + b;",
          },
        }),
      });

      expect(res.status).toBe(200);
      const job = await res.json();
      expect(job).toHaveProperty("id");
      expect(typeof job.id).toBe("string");
      createdJobId = job.id;
    });

    it("GET /api/credits/balance reflects deduction after job submission", async () => {
      const res = await fetch(`${BASE_URL}/api/credits/balance`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      const expectedBalance = 100 - sampleAgent.creditCost;
      expect(Number(data.balance)).toBe(expectedBalance);
    });

    it("GET /api/credits/ledger records job_charge debit transaction", async () => {
      const res = await fetch(`${BASE_URL}/api/credits/ledger`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });

      expect(res.status).toBe(200);
      const ledger = await res.json();
      const jobDebit = ledger.find((entry: any) => entry.reason === "job_charge" || entry.reason === "job_execution");
      expect(jobDebit).toBeDefined();
      expect(Number(jobDebit.amount)).toBe(-sampleAgent.creditCost);
    });

    it("GET /api/jobs/:id retrieves the created job by ID", async () => {
      const res = await fetch(`${BASE_URL}/api/jobs/${createdJobId}`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });

      expect(res.status).toBe(200);
      const job = await res.json();
      expect(job.id).toBe(createdJobId);
      expect(job.userId).toBe(userId);
    });

    it("GET /api/jobs lists user jobs in descending order with pagination", async () => {
      const res = await fetch(`${BASE_URL}/api/jobs`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      const jobs = json.data ?? json;
      expect(Array.isArray(jobs)).toBe(true);
      expect(json.pagination).toBeDefined();
      expect(json.pagination.page).toBe(1);
      const found = jobs.find((j: any) => j.id === createdJobId);
      expect(found).toBeDefined();
    });

    it("Rejects unauthenticated job submission with 401", async () => {
      const res = await fetch(`${BASE_URL}/api/jobs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: sampleAgent.id,
          inputPayload: { text: "hello" },
        }),
      });

      expect(res.status).toBe(401);
    });

    it("Rejects job submission for non-existent agent with 404", async () => {
      const res = await fetch(`${BASE_URL}/api/jobs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          agentId: "00000000-0000-0000-0000-000000000000",
          inputPayload: { text: "hello" },
        }),
      });

      expect(res.status).toBe(404);
    });

    it("Enforces tenant isolation: another user cannot access this job (404)", async () => {
      // Register a second distinct user
      const otherUserEmail = `other-${Date.now()}@example.com`;
      const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: otherUserEmail, password: "Password123!" }),
      });
      const otherUserData = await regRes.json();

      const res = await fetch(`${BASE_URL}/api/jobs/${createdJobId}`, {
        headers: { Authorization: `Bearer ${otherUserData.accessToken}` },
      });

      expect(res.status).toBe(404);
    });
  });

  describe("6. Role-Based Access Control (RBAC) & Admin Operations", () => {
    it("Standard user is blocked from admin routes with 403 Forbidden", async () => {
      const endpoints = [
        `${BASE_URL}/api/admin/users`,
        `${BASE_URL}/api/admin/jobs`,
        `${BASE_URL}/api/admin/agents`,
      ];

      for (const endpoint of endpoints) {
        const res = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${userToken}` },
        });
        expect(res.status).toBe(403);
      }
    });

    it("Admin logs in successfully via demo admin account", async () => {
      const res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "demo@example.com", password: "password123" }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.user.role).toBe("admin");
      adminToken = data.accessToken;
    });

    it("Admin can fetch all system users", async () => {
      const res = await fetch(`${BASE_URL}/api/admin/users`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(res.status).toBe(200);
      const users = await res.json();
      expect(Array.isArray(users)).toBe(true);
      expect(users.length).toBeGreaterThan(0);
    });

    it("Admin can fetch all system jobs", async () => {
      const res = await fetch(`${BASE_URL}/api/admin/jobs`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });

      expect(res.status).toBe(200);
      const jobs = await res.json();
      expect(Array.isArray(jobs)).toBe(true);
      expect(jobs.length).toBeGreaterThan(0);
    });

    it("Admin can create, update, toggle and delete an agent", async () => {
      // Create agent
      const createRes = await fetch(`${BASE_URL}/api/admin/agents`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: "E2E Temp Test Agent",
          description: "Temporary agent created during automated E2E testing",
          systemPrompt: "You are a test agent. Echo inputs accurately.",
          inputSchema: {
            fields: [
              { name: "testInput", label: "Test Input", type: "text", required: true },
            ],
          },
          creditCost: 1,
          isActive: true,
        }),
      });

      expect(createRes.status).toBe(201);
      const created = await createRes.json();
      expect(created.name).toBe("E2E Temp Test Agent");
      createdCustomAgentId = created.id;

      // Update agent
      const updateRes = await fetch(`${BASE_URL}/api/admin/agents/${createdCustomAgentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: "E2E Temp Test Agent (Updated)",
        }),
      });

      expect(updateRes.status).toBe(200);
      const updated = await updateRes.json();
      expect(updated.name).toBe("E2E Temp Test Agent (Updated)");

      // Toggle agent
      const toggleRes = await fetch(`${BASE_URL}/api/admin/agents/${createdCustomAgentId}/toggle`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ isActive: false }),
      });
      expect(toggleRes.status).toBe(200);
      const toggled = await toggleRes.json();
      expect(toggled.isActive).toBe(false);

      // Clean up: Delete agent
      const deleteRes = await fetch(`${BASE_URL}/api/admin/agents/${createdCustomAgentId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(deleteRes.status).toBe(200);
    });

    it("Admin can manually adjust user credits (grant & deduct) - ADM-01", async () => {
      // 1. Grant 50 credits
      const grantRes = await fetch(`${BASE_URL}/api/admin/users/${userId}/credits`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          amount: 50,
          reason: "E2E goodwill grant test",
        }),
      });
      expect(grantRes.status).toBe(200);
      const grantData = await grantRes.json();
      expect(grantData.success).toBe(true);
      expect(grantData.newBalance).toBeGreaterThanOrEqual(140); // 100 - job cost + 50

      // 2. Deduct 20 credits
      const deductRes = await fetch(`${BASE_URL}/api/admin/users/${userId}/credits`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          amount: -20,
          reason: "E2E deduction test",
        }),
      });
      expect(deductRes.status).toBe(200);
      const deductData = await deductRes.json();
      expect(deductData.success).toBe(true);
      expect(deductData.newBalance).toBe(grantData.newBalance - 20);
    });

    it("Admin can suspend and reactivate user, blocking suspended logins - ADM-02", async () => {
      // 1. Suspend user
      const suspendRes = await fetch(`${BASE_URL}/api/admin/users/${userId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ isSuspended: true }),
      });
      expect(suspendRes.status).toBe(200);
      const suspendData = await suspendRes.json();
      expect(suspendData.isSuspended).toBe(true);

      // 2. Suspended user login should be rejected with 403 Forbidden
      const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, password: userPassword }),
      });
      expect(loginRes.status).toBe(403);

      // 3. Reactivate user
      const reactivateRes = await fetch(`${BASE_URL}/api/admin/users/${userId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ isSuspended: false }),
      });
      expect(reactivateRes.status).toBe(200);
      const reactivateData = await reactivateRes.json();
      expect(reactivateData.isSuspended).toBe(false);

      // 4. Login succeeds again
      const reloginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, password: userPassword }),
      });
      expect(reloginRes.status).toBe(200);
    });

    it("Admin can update user role - ADM-02", async () => {
      // 1. Promote to admin
      const promoteRes = await fetch(`${BASE_URL}/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ role: "admin" }),
      });
      expect(promoteRes.status).toBe(200);
      const promoteData = await promoteRes.json();
      expect(promoteData.role).toBe("admin");

      // 2. Demote back to user
      const demoteRes = await fetch(`${BASE_URL}/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ role: "user" }),
      });
      expect(demoteRes.status).toBe(200);
      const demoteData = await demoteRes.json();
      expect(demoteData.role).toBe("user");
    });
  });

  describe("7. Real-Time WebSocket Infrastructure", () => {
    it("Rejects unauthenticated WebSocket connection", async () => {
      const ws = new WebSocket(WS_URL);
      const closePromise = new Promise<{ code: number; reason: string }>((resolve) => {
        ws.on("close", (code, reason) => {
          resolve({ code, reason: reason.toString() });
        });
      });

      const res = await closePromise;
      expect(res.code).toBe(1008); // 1008 Policy Violation (No token)
    });

    it("Accepts authenticated WebSocket connection with JWT token", async () => {
      const ws = new WebSocket(`${WS_URL}?token=${userToken}`);

      const openPromise = new Promise<boolean>((resolve, reject) => {
        ws.on("open", () => resolve(true));
        ws.on("error", (err) => reject(err));
        setTimeout(() => reject(new Error("WS connection timeout")), 5000);
      });

      const isOpen = await openPromise;
      expect(isOpen).toBe(true);

      ws.close();
    });
  });
});
