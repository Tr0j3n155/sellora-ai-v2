"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CampaignForm({ workspaceId, currency }: { workspaceId: string; currency: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);
    const form = new FormData(event.currentTarget);

    const response = await fetch(`/api/workspaces/${workspaceId}/campaigns`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        objective: form.get("objective") || undefined,
        budgetAmount: form.get("budgetAmount") || undefined,
        budgetCurrency: currency,
        startsAt: form.get("startsAt") ? new Date(String(form.get("startsAt"))).toISOString() : undefined,
        endsAt: form.get("endsAt") ? new Date(String(form.get("endsAt"))).toISOString() : undefined,
      }),
    });

    const body = (await response.json().catch(() => ({}))) as { error?: string; note?: string };
    setPending(false);
    if (!response.ok) {
      setError(body.error ?? "Something went wrong");
      return;
    }
    setMessage(body.note ?? "Campaign saved as a draft");
    event.currentTarget.reset();
    router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-lg border bg-card p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="campaign-name">Campaign name</Label>
          <Input id="campaign-name" name="name" required minLength={2} maxLength={160} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="campaign-objective">Objective</Label>
          <Input id="campaign-objective" name="objective" maxLength={80} placeholder="Traffic, sales, reach" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="campaign-budget">Budget ({currency})</Label>
          <Input id="campaign-budget" name="budgetAmount" inputMode="decimal" placeholder="500.00" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="campaign-start">Starts</Label>
          <Input id="campaign-start" name="startsAt" type="date" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="campaign-end">Ends</Label>
          <Input id="campaign-end" name="endsAt" type="date" />
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save draft campaign"}
      </Button>
    </form>
  );
}
