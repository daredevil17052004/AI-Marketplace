// src/services/jobService.ts
import { eq, sql, desc, or, ilike, and, SQL } from "drizzle-orm";
import { db } from "../db/index.js";
import { jobs, creditsLedger, agents, users } from "../db/schema.js";
import { enqueueAgentJob } from "../lib/queue.js";
import { InsufficientCreditsError, NotFoundError, ForbiddenError } from "../lib/errors.js";
import { getAgentById } from "./agentService.js";
import logger from "../lib/logger.js";
import { agentQueue } from "../lib/queue.js";
import { publishJobEvent } from "../lib/pubsub.js";
import { ValidationError } from "../lib/errors.js";
import { throwDeprecation } from "node:process";
import { text } from "node:stream/consumers";
import { success } from "zod";

export async function createJob(userId: string, agentId: string, inputPayload: Record<string, unknown>) {

  // Step 1: get agent (throws NotFoundError if missing)
  const agent = await getAgentById(agentId);

  // Check if user is suspended
  const [currentUser] = await db
    .select({ isSuspended: users.isSuspended })
    .from(users)
    .where(eq(users.id, userId));

  if (currentUser?.isSuspended) {
    throw new ForbiddenError("Account is suspended. Please contact support.");
  }

  // Step 2: check user's credit balance
  // SUM all ledger rows for this user
  const balanceResult = await db
    .select({ balance: sql<number>`sum(${creditsLedger.amount})` })
    .from(creditsLedger)
    .where(eq(creditsLedger.userId, userId));

  const balance = balanceResult[0]?.balance ?? 0;

  if (balance < agent.creditCost) {
    logger.warn({ userId, agentId, requiredCredits: agent.creditCost, currentCredits: balance }, 'Job creation blocked: Insufficient credits');
    throw new InsufficientCreditsError();
  }

  // Step 3: transaction — insert job + debit credits atomically
  const [newJob] = await db.transaction(async (tx) => {
    const [job] = await tx
      .insert(jobs)
      .values({
        userId,
        agentId,
        inputPayload,
        status: "pending",
      })
      .returning({ id: jobs.id });

    await tx.insert(creditsLedger).values({
      userId,
      amount: -agent.creditCost, // negative — this is a debit
      reason: "job_charge",
      jobId: job.id,
    });

    return [job];
  });

  // Step 4: enqueue AFTER the DB write succeeds
  await enqueueAgentJob({
    jobId: newJob.id,
    agentId,
    userId,
    inputPayload,
  });

  logger.info({ jobId: newJob.id, userId, agentId }, 'Job created and added to queue');

  return newJob;
}

export async function getJobById(jobId: string, userId: string) {
  const [job] = await db
    .select()
    .from(jobs)
    .where(eq(jobs.id, jobId))
    .limit(1);

  if (!job) throw new NotFoundError("Job");

  // Security: users can only see their own jobs
  if (job.userId !== userId) throw new NotFoundError("Job");

  return job;
}


export interface ListUserJobsOptions{
  page?: number;
  limit?: number;
  status?: string;
  agentId?: string;
  search?: string;
}
export async function listUserJobs(userId: string, options: ListUserJobsOptions = {}) {
  const page = Math.max(1,Number(options.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(options.limit) || 15));
  const offset = (page - 1) * limit;

  const filters: (SQL | undefined)[] = [eq(jobs.userId, userId)];

  if(options.status && options.status !== "ALL"){
    filters.push(eq(jobs.status,
      options.status.toLowerCase() as any
    ))
  }

  if (options.agentId) {
    filters.push(eq(jobs.agentId, options.agentId));
  }

  // Optional search by Job ID or Agent Name
  if (options.search && options.search.trim()) {
    const s = `%${options.search.trim()}%`;
    filters.push(
      or(
        sql`cast(${jobs.id} as text) ilike ${s}`,
        ilike(agents.name, s)
      )
    );
  }

  const whereClause = and(...filters);
  const [countResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(jobs)
    .leftJoin(agents, eq(jobs.agentId, agents.id))
    .where(whereClause);

  const total = Number(countResult?.count ?? 0);

  // 2. Fetch paginated slice joined with agents table (so agentName is included)
  const data = await db
    .select({
      id: jobs.id,
      userId: jobs.userId,
      agentId: jobs.agentId,
      agentName: agents.name,
      status: jobs.status,
      inputPayload: jobs.inputPayload,
      outputResult: jobs.outputResult,
      errorMessage: jobs.errorMessage,
      createdAt: jobs.createdAt,
      completedAt: jobs.completedAt,
      durationMs: jobs.durationMs,
    })
    .from(jobs)
    .leftJoin(agents, eq(jobs.agentId, agents.id))
    .where(whereClause)
    .orderBy(desc(jobs.createdAt))
    .limit(limit)
    .offset(offset);

  return {
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function  cancelJob(jobId:string, userId:string) {
  const [job] = await db
    .select()
    .from(jobs)
    .where(eq(jobs.id, jobId))
    .limit(1);

  if(!job) throw new NotFoundError("Job");
  if(job.userId !== userId){
    throw new NotFoundError("Job");
  }

  if(job.status !== "pending" && job.status !== "processing"){
    throw new ValidationError("Only pending or processing jobs can be cancelled.")
  }

  //eviction from bull mq
  try{
    const bullJob = await agentQueue.getJob(jobId);
    if(bullJob){
      await bullJob.remove();
    }
  }catch(err){
    logger.warn({ jobId, err }, "Failed to remove job from BullMQ queue");
  }

  const agent = await getAgentById(job.agentId);

  return await db.transaction(async (tx) => {
    await tx
      .update(jobs)
      .set({
        status: "failed",
        errorMessage: "Cancelled by user",
        completedAt: new Date(),
      })
      .where(eq(jobs.id, jobId));

    await tx
      .insert(creditsLedger)
      .values({
        userId,
        amount: agent.creditCost,
        reason: "job_refund",
        jobId,
      });

    await publishJobEvent(userId, {
      jobId,
      status: "failed",
      errorMessage: "Cancelled by user",
    });

    return {
      success: true,
      message: "Job cancelled and credits refunded.",
    };
  });

}