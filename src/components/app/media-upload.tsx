"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export function MediaUpload({ workspaceId, storageConfigured }: { workspaceId: string; storageConfigured: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);

    const response = await fetch(`/api/workspaces/${workspaceId}/media`, { method: "POST", body: form });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    setPending(false);

    if (!response.ok) {
      setError(body.error ?? "Upload failed");
      return;
    }
    event.currentTarget.reset();
    router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-lg border bg-card p-4">
      <div className="space-y-1.5">
        <Label htmlFor="media-file">Upload a file</Label>
        <input
          id="media-file"
          name="file"
          type="file"
          required
          disabled={!storageConfigured}
          className="block w-full text-sm file:me-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-sm"
        />
      </div>
      {!storageConfigured ? (
        <p className="text-sm text-muted-foreground">
          Storage is not configured, so uploads are disabled rather than silently dropped. Set the Supabase storage
          variables to turn this on.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending || !storageConfigured}>
        {pending ? "Uploading…" : "Upload"}
      </Button>
    </form>
  );
}
