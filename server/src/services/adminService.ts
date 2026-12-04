// src/services/adminService.ts
import { eq, sql, desc } from "drizzle-orm";
import { db } from "../db/index.js";
import { agents, jobs, users, creditsLedger } from "../db/schema.js";
import { NotFoundError, ValidationError } from "../lib/errors.js";
import { email, success } from "zod";
import { getUserChannel, publisher } from "../lib/pubsub.js";
import logger from "../lib/logger.js";

// ─── Agent Management ────────────────────────────────────────────────────────

export async function listAllAgents() {
  return db.select().from(agents).orderBy(desc(agents.createdAt));
}

export async function createAgent(
  data: {
    name: string;
    description: string;
    systemPrompt: string;
    inputSchema: Record<string, unknown>;
    creditCost?: number;
    isActive?: boolean;
  },
  adminUserId: string
) {
  const [agent] = await db
    .insert(agents)
    .values({
      name: data.name,
      description: data.description,
      systemPrompt: data.systemPrompt,
      inputSchema: data.inputSchema,
      creditCost: data.creditCost ?? 1,
      isActive: data.isActive ?? true,
      createdBy: adminUserId,
    })
    .returning();
  return agent;
}

export async function updateAgent(
  id: string,
  data: Partial<{
    name: string;
    description: string;
    systemPrompt: string;
    inputSchema: Record<string, unknown>;
    creditCost: number;
    isActive: boolean;
  }>
) {
  const [updated] = await db
    .update(agents)
    .set(data)
    .where(eq(agents.id, id))
    .returning();
  if (!updated) throw new NotFoundError("Agent");
  return updated;
}

export async function toggleAgent(id: string, isActive: boolean) {
  const [updated] = await db
    .update(agents)
    .set({ isActive })
    .where(eq(agents.id, id))
    .returning();
  if (!updated) throw new NotFoundError("Agent");
  return updated;
}

export async function deleteAgent(id: string) {
  const [deleted] = await db.delete(agents).where(eq(agents.id, id)).returning({ id: agents.id });
  if (!deleted) throw new NotFoundError("Agent");
  return { success: true };
}

// ─── Job Monitoring ──────────────────────────────────────────────────────────

export async function listAllJobs(limit = 100) {
  return db
    .select({
      id: jobs.id,
      userId: jobs.userId,
      agentId: jobs.agentId,
      status: jobs.status,
      inputPayload: jobs.inputPayload,
      outputResult: jobs.outputResult,
      errorMessage: jobs.errorMessage,
      createdAt: jobs.createdAt,
      completedAt: jobs.completedAt,
      durationMs: jobs.durationMs,
    })
    .from(jobs)
    .orderBy(desc(jobs.createdAt))
    .limit(limit);
}

// ─── User Management ─────────────────────────────────────────────────────────

export async function listAllUsers() {
  // Fetch all users with their computed credit balance
  const allUsers = await db
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
      isSuspended: users.isSuspended,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt));

  // Batch-fetch balances
  const balances = await db
    .select({
      userId: creditsLedger.userId,
      balance: sql<number>`coalesce(sum(${creditsLedger.amount}), 0)`,
    })
    .from(creditsLedger)
    .groupBy(creditsLedger.userId);

  const balanceMap = new Map(balances.map((b) => [b.userId, b.balance]));

  return allUsers.map((u) => ({
    ...u,
    creditsBalance: balanceMap.get(u.id) ?? 0,
  }));
}

export async function adjustUserCredits(
    adminUserId: string,
    targetUserId: string,
    amount: number,
    reason: string,
) {
  if(amount === 0){
    throw new ValidationError("Credit adjustment amount cannot be 0");
  }

  const [user] = await db 
    .select({id: users.id, email:users.email})
    .from(users)
    .where(eq(users.id, targetUserId))
    .limit(1);

  if(!user){
    throw new NotFoundError("User");
  }

  const [entry] = await db
    .insert(creditsLedger)
    .values({
      userId:targetUserId,
      amount,
      reason: reason.trim() || (amount > 0 ? "admin_grant" : "admin_deduction"),
    })
    .returning();

    const [balanceResult] = await db
    .select({
      balance: sql<number>`coalesce(sum(${creditsLedger.amount}), 0)`,
    })
    .from(creditsLedger)
    .where(eq(creditsLedger.userId, targetUserId));

    const newBalance = Number(balanceResult?.balance ?? 0);

    try{
      await publisher.publish(
        getUserChannel(targetUserId),
        JSON.stringify({
          type:"balance_updated",
          balance : newBalance,
        })
      )
    }catch(err){
      logger.warn({err, targetUserId}, "Failed to publish balance update via Redis");
    }

    logger.info({
      adminUserId, targetUserId, amount, reason, newBalance
    }, "Admin adjusted user credits");

    return{
      success: true,
      userId: targetUserId,
      newBalance,
      transactionId: entry.id,
    }
}


export async function updateUserStatus(
  adminUserId: string,
  targetUserId: string,
  isSuspended: boolean) 
  {
    if(adminUserId === targetUserId && isSuspended){
      throw new ValidationError("You cannot suspend your own admin account");
    }

    const [user] = await db
      .select({id: users.id})
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1);
  
    if(!user){
      throw new NotFoundError("User");
    }
    const [updated] = await db
    .update(users)
    .set({
      isSuspended,
      currentRefreshTokenId: isSuspended ? null : undefined,
    })
    .where(eq(users.id, targetUserId))
    .returning({
      id: users.id,
      email: users.email,
      role: users.role,
      isSuspended: users.isSuspended,
    });

  logger.info({ adminUserId, targetUserId, isSuspended }, "Admin updated user status");

  return updated;
}

// ADM-02: Update User Role (user <-> admin)
export async function updateUserRole(
  adminUserId: string,
  targetUserId: string,
  role: "user" | "admin"
) {
  if (adminUserId === targetUserId && role !== "admin") {
    throw new ValidationError("You cannot revoke your own admin role");
  }

  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, targetUserId))
    .limit(1);

  if (!user) {
    throw new NotFoundError("User");
  }

  const [updated] = await db
    .update(users)
    .set({ role })
    .where(eq(users.id, targetUserId))
    .returning({
      id: users.id,
      email: users.email,
      role: users.role,
      isSuspended: users.isSuspended,
    });

  logger.info({ adminUserId, targetUserId, role }, "Admin updated user role");

  return updated;
}
