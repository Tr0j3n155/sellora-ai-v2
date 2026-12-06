import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import type { PGlite } from "@electric-sql/pglite";
import { createTestDb, type TestDb } from "@/test/pglite";
import { approveTask, createTask, executeTask } from "@/lib/ai/service";
import { aiTaskSteps, contentItems } from "@/db/schema";
import { seedWorkspace } from "./helpers";

let db: TestDb;
let client: PGlite;
let workspaceId: string;
let userId: string;

beforeAll(async () => {
  const created = await createTestDb();
  db = created.db;
  client = created.client;
  const seeded = await seedWorkspace(db, "ai", "owner");
  workspaceId = seeded.workspace.id;
  userId = seeded.user.id;
  process.env.AI_PROVIDER = "mock";
  process.env.SESSION_SECRET = "test-secret-test-secret-test-secret-32";
});

afterAll(async () => {
  await client.close();
});

describe("AI command center", () => {
  it("plans without executing and asks for approval", async () => {
    const { task, plan } = await createTask({
      db, workspaceId, userId, role: "owner",
      command: "Write three captions for my new lamp product",
    });
    expect(task.status).toBe("approval_required");
    expect(plan.steps.length).toBeGreaterThan(0);
    const steps = await db.select().from(aiTaskSteps).where(eq(aiTaskSteps.taskId, task.id));
    expect(steps).toHaveLength(plan.steps.length);
    expect(steps.every((step) => step.status === "pending")).toBe(true);
    const content = await db.select().from(contentItems).where(eq(contentItems.workspaceId, workspaceId));
    expect(content).toHaveLength(0);
  });

  it("refuses to run a task that is still waiting for approval", async () => {
    const { task } = await createTask({ db, workspaceId, userId, role: "owner", command: "Post a caption about our summer sale" });
    await expect(executeTask({ db, workspaceId, taskId: task.id, userId, role: "owner" })).rejects.toThrow(/waiting for approval/);
  });

  it("approval alone does not execute anything, execution does", async () => {
    const { task } = await createTask({ db, workspaceId, userId, role: "owner", command: "Write a caption announcing the new lamp" });
    const approved = await approveTask({ db, workspaceId, taskId: task.id, userId, role: "owner", decision: "approved" });
    expect(approved.status).toBe("queued");
    const beforeRun = await db.select().from(contentItems).where(and(eq(contentItems.workspaceId, workspaceId), eq(contentItems.status, "draft")));
    expect(beforeRun).toHaveLength(0);
    const executed = await executeTask({ db, workspaceId, taskId: task.id, userId, role: "owner" });
    expect(executed.status).toBe("completed");
    const afterRun = await db.select().from(contentItems).where(and(eq(contentItems.workspaceId, workspaceId), eq(contentItems.status, "draft")));
    expect(afterRun).toHaveLength(1);
  });

  it("does not let a task run twice", async () => {
    const { task } = await createTask({ db, workspaceId, userId, role: "owner", command: "Write a caption about lamps" });
    await approveTask({ db, workspaceId, taskId: task.id, userId, role: "owner", decision: "approved" });
    await executeTask({ db, workspaceId, taskId: task.id, userId, role: "owner" });
    await expect(executeTask({ db, workspaceId, taskId: task.id, userId, role: "owner" })).rejects.toThrow(/cannot run again/);
  });

  it("keeps editors from approving and viewers from running commands", async () => {
    const editor = await seedWorkspace(db, "editor-ws", "editor");
    const viewer = await seedWorkspace(db, "viewer-ws", "viewer");
    const { task } = await createTask({ db, workspaceId: editor.workspace.id, userId: editor.user.id, role: "editor", command: "Write a caption" });
    await expect(
      approveTask({ db, workspaceId: editor.workspace.id, taskId: task.id, userId: editor.user.id, role: "editor", decision: "approved" }),
    ).rejects.toThrow(/cannot approve/);
    await expect(
      createTask({ db, workspaceId: viewer.workspace.id, userId: viewer.user.id, role: "viewer", command: "Write a caption" }),
    ).rejects.toThrow(/cannot run AI commands/);
  });

  it("scopes a task to its workspace", async () => {
    const other = await seedWorkspace(db, "other-ws", "owner");
    const { task } = await createTask({ db, workspaceId, userId, role: "owner", command: "Write a caption" });
    await expect(
      approveTask({ db, workspaceId: other.workspace.id, taskId: task.id, userId: other.user.id, role: "owner", decision: "approved" }),
    ).rejects.toThrow(/not found in this workspace/);
  });
});
