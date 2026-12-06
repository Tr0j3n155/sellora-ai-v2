import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSession } from "@/lib/auth/session-server";
import { locales } from "@/lib/i18n/dictionaries";

const schema = z.object({ locale: z.enum(locales) });

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to continue" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Unsupported language" }, { status: 422 });

  await db.update(users).set({ locale: parsed.data.locale, updatedAt: new Date() }).where(eq(users.id, session.user.id));
  return NextResponse.json({ locale: parsed.data.locale });
}
