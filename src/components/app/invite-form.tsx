"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function InviteForm({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [acceptPath, setAcceptPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);
    const form = new FormData(event.currentTarget);

    const response = await fetch(`/api/workspaces/${workspaceId}/members`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), role: form.get("role") }),
    });

    const body = (await response.json().catch(() => ({}))) as { error?: string; note?: string; acceptPath?: string };
    setPending(false);
    if (!response.ok) {
      setError(body.error ?? "Something went wrong");
      return;
    }
    setMessage(body.note ?? "Invitation recorded");
    setAcceptPath(body.acceptPath ?? null);
    event.currentTarget.reset();
    router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-lg border bg-card p-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="invite-email">Email</Label>
          <Input id="invite-email" name="email" type="email" required placeholder="teammate@company.com" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="invite-role">Role</Label>
          <select
            id="invite-role"
            name="role"
            defaultValue="editor"
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
          >
            <option value="admin">Admin</option>
            <option value="editor">Editor</option>
            <option value="viewer">Viewer</option>
          </select>
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "Recording…" : "Invite"}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      {acceptPath ? (
        <p className="text-sm">
          Accept link:{" "}
          <a className="break-all text-primary underline-offset-4 hover:underline" href={acceptPath}>
            {typeof window === "undefined" ? acceptPath : `${window.location.origin}${acceptPath}`}
          </a>
        </p>
      ) : null}
    </form>
  );
}
