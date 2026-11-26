import "dotenv/config";
import WebSocket from "ws";

const BASE_URL = process.env.API_URL || "http://localhost:4000";
const WS_URL = BASE_URL.replace(/^http/, "ws");

const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
};

let passed = 0;
let failed = 0;

async function testStep(name: string, fn: () => Promise<void>) {
  const start = Date.now();
  process.stdout.write(`  ${colors.dim}▶${colors.reset} ${name}... `);
  try {
    await fn();
    const duration = Date.now() - start;
    console.log(`${colors.green}✔ PASS${colors.reset} ${colors.dim}(${duration}ms)${colors.reset}`);
    passed++;
  } catch (err: any) {
    const duration = Date.now() - start;
    console.log(`${colors.red}✖ FAIL${colors.reset} ${colors.dim}(${duration}ms)${colors.reset}`);
    console.error(`    ${colors.red}Error: ${err.message}${colors.reset}`);
    failed++;
  }
}

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

async function main() {
  console.log(`\n${colors.cyan}${colors.bold}══════════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.cyan}${colors.bold}       NOVYRA PLATFORM — END-TO-END (E2E) TEST RUNNER              ${colors.reset}`);
  console.log(`${colors.cyan}${colors.bold}══════════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`Target API: ${colors.bold}${BASE_URL}${colors.reset}\n`);

  let userToken = "";
  let userRefreshToken = "";
  let userId = "";
  let userEmail = `novyra-cli-${Date.now()}@example.com`;
  const userPassword = "Password123!";
  let adminToken = "";
  let sampleAgent: any = null;
  let createdJobId = "";
  let tempAgentId = "";

  console.log(`${colors.bold}[1/7] System & Infrastructure Check${colors.reset}`);
  await testStep("Healthcheck endpoint (/health)", async () => {
    const res = await fetch(`${BASE_URL}/health`);
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert(data.ok === true, "Health status was not ok");
  });

  console.log(`\n${colors.bold}[2/7] Authentication & Token Lifecycle${colors.reset}`);
  await testStep("User registration with 100 bonus credits", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: userEmail, password: userPassword }),
    });
    assert(res.status === 201, `Registration returned ${res.status}`);
    const data = await res.json();
    assert(!!data.accessToken, "Missing accessToken");
    assert(!!data.refreshToken, "Missing refreshToken");
    userToken = data.accessToken;
    userRefreshToken = data.refreshToken;
    userId = data.user.id;
  });

  await testStep("Prevent duplicate email registration (409 Conflict)", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: userEmail, password: userPassword }),
    });
    assert(res.status === 409, `Expected 409, got ${res.status}`);
  });

  await testStep("User login with password", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: userEmail, password: userPassword }),
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    userToken = data.accessToken;
    userRefreshToken = data.refreshToken;
  });

  await testStep("Token rotation refresh (/api/auth/refresh)", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: userRefreshToken }),
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert(typeof data.accessToken === "string", "Missing refreshed accessToken");
  });

  await testStep("Fetch authenticated profile (/api/auth/me)", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert(data.id === userId, "User ID does not match");
  });

  console.log(`\n${colors.bold}[3/7] Credits Ledger & Balance${colors.reset}`);
  await testStep("Initial balance reflects 100 credits", async () => {
    const res = await fetch(`${BASE_URL}/api/credits/balance`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert(Number(data.balance) === 100, `Expected balance 100, got ${data.balance}`);
  });

  await testStep("Credit ledger contains signup_bonus entry", async () => {
    const res = await fetch(`${BASE_URL}/api/credits/ledger`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const ledger = await res.json();
    const bonus = ledger.find((e: any) => e.reason === "signup_bonus");
    assert(!!bonus && Number(bonus.amount) === 100, "Signup bonus missing or wrong amount");
  });

  await testStep("Razorpay order creation (/api/credits/order)", async () => {
    const res = await fetch(`${BASE_URL}/api/credits/order`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ credits: 50 }),
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const order = await res.json();
    assert(!!order.orderId && order.currency === "INR", "Invalid Razorpay order");
  });

  console.log(`\n${colors.bold}[4/7] Agent Discovery & Catalog${colors.reset}`);
  await testStep("List marketplace agents (/api/agents)", async () => {
    const res = await fetch(`${BASE_URL}/api/agents`);
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const agents = await res.json();
    assert(Array.isArray(agents) && agents.length > 0, "No agents returned");
    sampleAgent = agents[0];
  });

  await testStep("Get single agent details (/api/agents/:id)", async () => {
    const res = await fetch(`${BASE_URL}/api/agents/${sampleAgent.id}`);
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const agent = await res.json();
    assert(agent.name === sampleAgent.name, "Agent name mismatch");
  });

  console.log(`\n${colors.bold}[5/7] Job Execution & Credit Deduction${colors.reset}`);
  await testStep("Submit agent execution job (/api/jobs)", async () => {
    const res = await fetch(`${BASE_URL}/api/jobs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        agentId: sampleAgent.id,
        inputPayload: { text: "E2E CLI execution payload test" },
      }),
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const job = await res.json();
    assert(!!job.id, "Missing job id");
    createdJobId = job.id;
  });

  await testStep("Verify immediate credit debit from user balance", async () => {
    const res = await fetch(`${BASE_URL}/api/credits/balance`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    const data = await res.json();
    const expected = 100 - sampleAgent.creditCost;
    assert(Number(data.balance) === expected, `Expected ${expected}, got ${data.balance}`);
  });

  await testStep("Fetch job status by ID (/api/jobs/:id)", async () => {
    const res = await fetch(`${BASE_URL}/api/jobs/${createdJobId}`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const job = await res.json();
    assert(job.id === createdJobId, "Job id mismatch");
  });

  await testStep("List user jobs (/api/jobs)", async () => {
    const res = await fetch(`${BASE_URL}/api/jobs`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const jobs = await res.json();
    assert(jobs.some((j: any) => j.id === createdJobId), "Created job not in job list");
  });

  console.log(`\n${colors.bold}[6/7] RBAC & Admin Governance${colors.reset}`);
  await testStep("Block normal user from admin routes (403 Forbidden)", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(res.status === 403, `Expected 403, got ${res.status}`);
  });

  await testStep("Admin login (demo@example.com)", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "demo@example.com", password: "password123" }),
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert(data.user.role === "admin", "User does not have admin role");
    adminToken = data.accessToken;
  });

  await testStep("Admin agent management (Create, Update, Delete)", async () => {
    // 1. Create
    const createRes = await fetch(`${BASE_URL}/api/admin/agents`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: "CLI E2E Test Agent",
        description: "CLI temp agent",
        systemPrompt: "Echo",
        inputSchema: { fields: [] },
        creditCost: 1,
      }),
    });
    assert(createRes.status === 201, `Create failed with ${createRes.status}`);
    const created = await createRes.json();
    tempAgentId = created.id;

    // 2. Update
    const updateRes = await fetch(`${BASE_URL}/api/admin/agents/${tempAgentId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: "CLI E2E Agent (Updated)" }),
    });
    assert(updateRes.status === 200, `Update failed with ${updateRes.status}`);

    // 3. Delete
    const deleteRes = await fetch(`${BASE_URL}/api/admin/agents/${tempAgentId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(deleteRes.status === 200, `Delete failed with ${deleteRes.status}`);
  });

  console.log(`\n${colors.bold}[7/7] Real-Time WebSocket Infrastructure${colors.reset}`);
  await testStep("Reject unauthenticated WebSocket connection (1008 Policy Violation)", async () => {
    const ws = new WebSocket(WS_URL);
    const closeCode = await new Promise<number>((resolve) => {
      ws.on("close", (code) => resolve(code));
    });
    assert(closeCode === 1008, `Expected close code 1008, got ${closeCode}`);
  });

  await testStep("Authenticate and open real-time WebSocket connection", async () => {
    const ws = new WebSocket(`${WS_URL}?token=${userToken}`);
    const connected = await new Promise<boolean>((resolve, reject) => {
      ws.on("open", () => resolve(true));
      ws.on("error", (err) => reject(err));
      setTimeout(() => reject(new Error("Timeout")), 4000);
    });
    assert(connected, "WebSocket connection failed to open");
    ws.close();
  });

  console.log(`\n${colors.cyan}${colors.bold}══════════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`Summary: ${colors.green}${passed} Passed${colors.reset} | ${colors.red}${failed} Failed${colors.reset} | Total: ${passed + failed}`);
  console.log(`${colors.cyan}${colors.bold}══════════════════════════════════════════════════════════════════${colors.reset}\n`);

  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Fatal error running E2E suite:", err);
  process.exit(1);
});
