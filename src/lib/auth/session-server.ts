import { cookies } from "next/headers";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users, workspaceMembers, workspaces } from "@/db/schema";
import { SESSION_COOKIE, verifySessionToken } from "./session";
import { sha256 } from "@/lib/ids";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  locale: string;
  isPlatformAdmin: boolean;
};

export type ActiveSession = {
  user: SessionUser;
  sessionId: string;
  activeWorkspaceId: string | null;
};

export const getSession = async (): Promise<ActiveSession | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token || !verifySessionToken(token)) return null;

  const rows = await db
    .select({
      sessionId: sessions.id,
      activeWorkspaceId: sessions.activeWorkspaceId,
      userId: users.id,
      email: users.email,
      name: users.name,
      locale: users.locale,
      isPlatformAdmin: users.isPlatformAdmin,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(token)), isNull(sessions.revokedAt), gt(sessions.expiresAt, new Date())))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    sessionId: row.sessionId,
    activeWorkspaceId: row.activeWorkspaceId,
    user: {
      id: row.userId,
      email: row.email,
      name: row.name,
      locale: row.locale,
      isPlatformAdmin: row.isPlatformAdmin,
    },
  };
};

export const requireSession = async (): Promise<ActiveSession> => {
  const session = await getSession();
  if (!session) {
    const error = new Error("Sign in to continue");
    error.name = "UnauthenticatedError";
    throw error;
  }
  return session;
};

export const listUserWorkspaces = async (userId: string) =>
  db
    .select({
      id: workspaces.id,
      name: workspaces.name,
      slug: workspaces.slug,
      role: workspaceMembers.role,
      currency: workspaces.currency,
      timezone: workspaces.timezone,
    })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
    .where(eq(workspaceMembers.userId, userId));
