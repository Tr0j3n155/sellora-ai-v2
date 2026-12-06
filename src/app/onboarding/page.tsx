import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { workspaces, workspaceMembers } from "@/db/schema";
import { getSession } from "@/lib/auth/session-server";
import { OnboardingForm } from "@/components/auth/onboarding-form";

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const rows = await db
    .select({
      name: workspaces.name,
      slug: workspaces.slug,
      currency: workspaces.currency,
      timezone: workspaces.timezone,
      enabledModules: workspaces.enabledModules,
      role: workspaceMembers.role,
    })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
    .where(eq(workspaceMembers.userId, session.user.id))
    .limit(1);

  const workspace = rows[0] ?? null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center gap-6 px-6 py-10">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">
          {workspace ? "Workspace setup" : "Set up your workspace"}
        </h1>
        <p className="text-sm text-muted-foreground">
          Currency, timezone and modules are yours to choose. Nothing here assumes a country, and you can skip every
          outside integration.
        </p>
      </header>
      <OnboardingForm
        hasWorkspace={Boolean(workspace)}
        defaultName={workspace?.name ?? ""}
        defaultCurrency={workspace?.currency ?? ""}
        defaultTimezone={workspace?.timezone ?? ""}
        defaultModules={workspace?.enabledModules ?? []}
      />
    </main>
  );
}
