import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { workspaceMembers } from "@/db/schema";
import { assertCan, type Action, type Role } from "@/lib/authz";
import { forbidden, notFound, unauthenticated } from "@/lib/errors";
import { getSession, type ActiveSession } from "@/lib/auth/session-server";

export type WorkspaceContext = {
  session: ActiveSession;
  workspaceId: string;
  role: Role;
};

export const requireUser = async (): Promise<ActiveSession> => {
  const session = await getSession();
  if (!session) throw unauthenticated();
  return session;
};

export const requireMembership = async (workspaceId: string): Promise<WorkspaceContext> => {
  const session = await requireUser();
  const rows = await db
    .select({ role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, session.user.id)))
    .limit(1);

  const membership = rows[0];
  if (!membership) throw forbidden("You are not a member of this workspace");

  return { session, workspaceId, role: membership.role as Role };
};

export const requireWorkspaceAction = async (workspaceId: string, action: Action): Promise<WorkspaceContext> => {
  const context = await requireMembership(workspaceId);
  try {
    assertCan(context.role, action);
  } catch {
    throw forbidden(`Your role (${context.role}) cannot ${action}`);
  }
  return context;
};

export const requireActiveWorkspace = async (): Promise<WorkspaceContext> => {
  const session = await requireUser();
  if (!session.activeWorkspaceId) throw notFound("No active workspace selected");
  return requireMembership(session.activeWorkspaceId);
};
