"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const MODULES = [
  { key: "marketing", label: "Marketing", hint: "Content, calendar, publishing" },
  { key: "sales", label: "Sales", hint: "Products, orders, inventory" },
  { key: "crm", label: "Conversations", hint: "Inbox, customers, deals" },
  { key: "ai", label: "AI Command Center", hint: "Plans, approvals, execution" },
  { key: "automation", label: "Automations", hint: "Triggers and scheduled work" },
] as const;

const CURRENCIES = ["USD", "EUR", "GBP", "EGP", "AED", "SAR", "INR", "CAD", "AUD", "JPY", "BRL", "ZAR"];

export function OnboardingForm({
  defaultName,
  defaultCurrency,
  defaultTimezone,
  defaultModules,
  hasWorkspace,
}: {
  defaultName: string;
  defaultCurrency: string;
  defaultTimezone: string;
  defaultModules: string[];
  hasWorkspace: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [modules, setModules] = useState<string[]>(defaultModules.length > 0 ? defaultModules : ["marketing", "sales", "ai"]);
  const timezones = Intl.supportedValuesOf("timeZone");

  const toggle = (key: string) =>
    setModules((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);

    const response = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        workspaceName: form.get("workspaceName"),
        currency: form.get("currency"),
        timezone: form.get("timezone"),
        modules,
      }),
    });

    setPending(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      setError(body.error ?? "Something went wrong");
      return;
    }
    const body = (await response.json()) as { workspaceSlug: string };
    router.push(`/app/${body.workspaceSlug}`);
    router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="workspaceName">Business or workspace name</Label>
        <Input id="workspaceName" name="workspaceName" defaultValue={defaultName} required minLength={2} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="currency">Currency</Label>
          <select
            id="currency"
            name="currency"
            defaultValue={defaultCurrency || ""}
            required
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
          >
            <option value="" disabled>
              Choose a currency
            </option>
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="timezone">Timezone</Label>
          <select
            id="timezone"
            name="timezone"
            defaultValue={defaultTimezone || ""}
            required
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
          >
            <option value="" disabled>
              Choose a timezone
            </option>
            {timezones.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Modules you need</legend>
        <p className="text-xs text-muted-foreground">Everything works without connecting an outside account.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {MODULES.map((module) => (
            <label
              key={module.key}
              className="flex cursor-pointer items-start gap-2 rounded-md border p-3 text-sm hover:bg-secondary/50"
            >
              <input
                type="checkbox"
                checked={modules.includes(module.key)}
                onChange={() => toggle(module.key)}
                className="mt-0.5"
              />
              <span>
                <span className="block font-medium">{module.label}</span>
                <span className="block text-xs text-muted-foreground">{module.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <Button type="submit" disabled={pending || modules.length === 0} className="w-full">
        {pending ? "Saving…" : hasWorkspace ? "Save workspace settings" : "Create workspace"}
      </Button>
    </form>
  );
}
