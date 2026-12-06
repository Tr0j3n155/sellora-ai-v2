import { and, eq } from "drizzle-orm";
import type { Database } from "@/db";
import { aiTaskSteps, aiTasks, aiUsage, approvals, auditEvents } from "@/db/schema";
import type { Role } from "@/lib/authz";
import { can } from "@/lib/authz";
import { conflict, forbidden, notFound } from "@/lib/errors";
import { idempotencyKey } from "@/lib/ids";
import { getAiProvider } from "./registry";
import { parsePlan, PLAN_PROMPT, type Plan } from "./plan";
import { assertToolAllowed, toolCatalogue, type ToolContext } from "./tools";

export const planCommand = async (input: {
  db: Database;
  workspaceId: string;
  userId: string;
  role: Role;
  command: string;
}): Promise<{ plan: Plan; model: string }> => {
  const provider = getAiProvider();
  const catalogue = toolCatalogue().map((tool) => `- ${tool.name}: ${tool.description}`).join("\n");

  const result = await provider.complete({
    messages: [
      { role: "system", content: `${PLAN_PROMPT}\n\nAvailable tools:\n${catalogue}` },
      { role: "user", content: input.command },
    ],
  });

  const plan = parsePlan(result.text);
  for (const step of plan.steps) assertToolAllowed(input.role, step.tool);

  await input.db.insert(aiUsage).values({
    workspaceId: input.workspaceId,
    provider: provider.name,
    model: result.model,
    promptTokens: result.usage.promptTokens,
    completionTokens: result.usage.completionTokens,
    costUsd: result.usage.costUsd.toFixed(6),
    latencyMs: result.latencyMs,
  });

  return { plan, model: result.model };
};

export const createTask = async (input: {
  db: Database;
  workspaceId: string;
  userId: string;
  role: Role;
  command: string;
  requiresApproval?: boolean;
}) => {
  if (!can(input.role, "ai.run")) throw forbidden(`Your role (${input.role}) cannot run AI commands`);
  const command = input.command.trim();
  if (command.length < 3) throw conflict("Give the command a little more to work with");

  const { plan } = await planCommand({ ...input, command });
  const requiresApproval = input.requiresApproval ?? true;

  const rows = await input.db
    .insert(aiTasks)
    .values({
      workspaceId: input.workspaceId,
      requestedBy: input.userId,
      command,
      plan: plan.steps,
      status: requiresApproval ? "approval_required" : "planned",
      requiresApproval,
      idempotencyKey: idempotencyKey(input.workspaceId, command, Date.now().toString()),
    })
    .returning();

  const task = rows[0]!;

  await input.db.insert(aiTaskSteps).values(
    plan.steps.map((step, index) => ({
      workspaceId: input.workspaceId,
      taskId: task.id,
      stepIndex: index,
      toolName: step.tool,
      input: step.args,
      status: "pending" as const,
    })),
  );

  if (requiresApproval) {
    await input.db.insert(approvals).values({
      workspaceId: input.workspaceId,
      subjectType: "ai_task",
      subjectId: task.id,
      requestedBy: input.userId,
      decision: "pending",
    });
  }

  await input.db.insert(auditEvents).values({
    workspaceId: input.workspaceId,
    actorUserId: input.userId,
    action: "ai_task.created",
    targetType: "ai_task",
    targetId: task.id,
    metadata: { steps: plan.steps.length, requiresApproval },
  });

  return { task, plan };
};

export const approveTask = async (input: {
  db: Database;
  workspaceId: string;
  taskId: string;
  userId: string;
  role: Role;
  decision: "approved" | "rejected";
}) => {
  if (!can(input.role, "ai.approve")) throw forbidden(`Your role (${input.role}) cannot approve tasks`);

  const rows = await input.db
    .select()
    .from(aiTasks)
    .where(and(eq(aiTasks.id, input.taskId), eq(aiTasks.workspaceId, input.workspaceId)))
    .limit(1);
  const task = rows[0];
  if (!task) throw notFound("Task not found in this workspace");
  if (task.status !== "approval_required") throw conflict(`This task is ${task.status}, not waiting for approval`);

  await input.db
    .update(aiTasks)
    .set({
      status: input.decision === "approved" ? "queued" : "cancelled",
      approvedBy: input.userId,
      approvedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(aiTasks.id, task.id));

  await input.db
    .update(approvals)
    .set({ decision: input.decision, decidedBy: input.userId, decidedAt: new Date() })
    .where(and(eq(approvals.subjectType, "ai_task"), eq(approvals.subjectId, task.id)));

  await input.db.insert(auditEvents).values({
    workspaceId: input.workspaceId,
    actorUserId: input.userId,
    action: `ai_task.${input.decision}`,
    targetType: "ai_task",
    targetId: task.id,
  });

  return { ...task, status: input.decision === "approved" ? "queued" : "cancelled" };
};

export const executeTask = async (input: {
  db: Database;
  workspaceId: string;
  taskId: string;
  userId: string;
  role: Role;
}) => {
  if (!can(input.role, "ai.run")) throw forbidden(`Your role (${input.role}) cannot execute tasks`);

  const rows = await input.db
    .select()
    .from(aiTasks)
    .where(and(eq(aiTasks.id, input.taskId), eq(aiTasks.workspaceId, input.workspaceId)))
    .limit(1);
  const task = rows[0];
  if (!task) throw notFound("Task not found in this workspace");
  if (task.requiresApproval && task.status === "approval_required") throw conflict("This task is still waiting for approval");
  if (task.status !== "queued" && task.status !== "planned") throw conflict(`This task is ${task.status} and cannot run again`);

  await input.db
    .update(aiTasks)
    .set({ status: "running", startedAt: new Date(), updatedAt: new Date() })
    .where(eq(aiTasks.id, task.id));

  const steps = await input.db
    .select()
    .from(aiTaskSteps)
    .where(eq(aiTaskSteps.taskId, task.id))
    .orderBy(aiTaskSteps.stepIndex);

  const ctx: ToolContext = { db: input.db, workspaceId: input.workspaceId, userId: input.userId, role: input.role };

  let failed = 0;
  const summaries: string[] = [];

  for (const step of steps) {
    await input.db.update(aiTaskSteps).set({ status: "running", startedAt: new Date() }).where(eq(aiTaskSteps.id, step.id));
    try {
      const tool = assertToolAllowed(input.role, step.toolName);
      const result = await tool.run(ctx, step.input ?? {});
      summaries.push(result.summary);
      if (!result.ok) failed += 1;
      await input.db
        .update(aiTaskSteps)
        .set({
          status: result.ok ? "completed" : "failed",
          output: (result.data ?? {}) as Record<string, unknown>,
          errorMessage: result.ok ? null : result.summary,
          finishedAt: new Date(),
        })
        .where(eq(aiTaskSteps.id, step.id));
    } catch (error) {
      failed += 1;
      await input.db
        .update(aiTaskSteps)
        .set({
          status: "failed",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
          finishedAt: new Date(),
        })
        .where(eq(aiTaskSteps.id, step.id));
    }
  }

  const status = failed === 0 ? "completed" : failed === steps.length ? "failed" : "partially_completed";

  const updated = await input.db
    .update(aiTasks)
    .set({
      status,
      resultSummary: summaries.join(" ").slice(0, 1000),
      finishedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(aiTasks.id, task.id))
    .returning();

  await input.db.insert(auditEvents).values({
    workspaceId: input.workspaceId,
    actorUserId: input.userId,
    action: "ai_task.executed",
    targetType: "ai_task",
    targetId: task.id,
    metadata: { status, failed },
  });

  return updated[0]!;
};
