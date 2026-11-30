import { eq, and, ilike, or, SQL } from "drizzle-orm";
import { db } from "../db/index.js";
import { agents } from "../db/schema.js";
import { NotFoundError } from "../lib/errors.js";
import { desc } from "drizzle-orm";

export interface ListAgentsOptions{
    search?: string;
    category?: string;
    isActive?: boolean;
}

export async function listAgents(options: ListAgentsOptions = {}) {
    const filters: (SQL | undefined)[] = [];

    if (options.isActive !== undefined) {
        filters.push(eq(agents.isActive, options.isActive));
    } else {
        filters.push(eq(agents.isActive, true));
    }

    if (options.search && options.search.trim()) {
        const s = `%${options.search.trim()}%`;
        filters.push(
            or(
                ilike(agents.name, s),
                ilike(agents.description, s),
                ilike(agents.systemPrompt, s)
            )
        );
    }

    return db
        .select()
        .from(agents)
        .where(and(...filters))
        .orderBy(desc(agents.createdAt));
}
export async function getAgentById(id: string){
    const [agent] = await db
        .select()
        .from(agents)
        .where(eq(agents.id, id))
        .limit(1);

    if(!agent){
        throw new NotFoundError("Agent");
    }

    return agent;
}