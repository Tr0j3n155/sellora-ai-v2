"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

type Task = {
  id: string;
  command: string;
  status: string;
  plan: { tool: string; args: Record<string, unknown> }[];
  resultSummary: string | null;
};

const statusVariant = (status: string) => {
  if (status === "completed") return "success" as const;
  if (status === "failed") return "destructive" as const;
  if (status === "approval_required") return "warning" as const;
  return "secondary" as const;
};

export function CommandClient({
  workspaceId,
  initialTasks,
  labels,
}: {
  workspaceId: string;
  initialTasks: Task[];
  labels: Record<string, string>;
}) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [command, setCommand] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const call = async (path: string, body: unknown) => {
    setBusy(true);
    setError(null);
    const response = await fetch(`/api/workspaces/${workspaceId}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = (await response.json().catch(() => ({}))) as { task?: Task; error?: string };
    setBusy(false);
    if (!response.ok) {
      setError(payload.error ?? "Something went wrong");
      return null;
    }
    return payload.task ?? null;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const task = await call("/tasks", { command });
    if (task) {
      setTasks((current) => [task, ...current]);
      setCommand("");
    }
  };

  const act = async (taskId: string, action: "approve" | "reject" | "run") => {
    const updated = await call(`/tasks/${taskId}`, { action });
    if (updated) setTasks((current) => current.map((task) => (task.id === taskId ? { ...task, ...updated } : task)));
  };

  return (
    <div className="space-y-5">
      <form onSubmit={submit} className="flex gap-2">
        <Input
          value={command}
          onChange={(event) => setCommand(event.target.value)}
          placeholder={labels["command.placeholder"]}
          aria-label={labels["command.title"]}
        />
        <Button type="submit" disabled={busy || command.trim().length < 3}>
          {labels["command.plan"]}
        </Button>
      </form>

      {error ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="space-y-3">
        {tasks.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              {labels["overview.emptyHint"]}
            </CardContent>
          </Card>
        ) : null}

        {tasks.map((task) => (
          <Card key={task.id}>
            <CardHeader className="flex-row items-center justify-between gap-3">
              <CardTitle className="text-sm font-medium" dir="auto">
                {task.command}
              </CardTitle>
              <Badge variant={statusVariant(task.status)}>{task.status}</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <ol className="space-y-1 text-sm text-muted-foreground">
                {task.plan.map((step, index) => (
                  <li key={`${task.id}-${index}`}>
                    {index + 1}. <span className="font-mono text-xs">{step.tool}</span>
                  </li>
                ))}
              </ol>
              {task.resultSummary ? <p className="text-sm">{task.resultSummary}</p> : null}
              <div className="flex flex-wrap gap-2">
                {task.status === "approval_required" ? (
                  <>
                    <Button size="sm" onClick={() => act(task.id, "approve")} disabled={busy}>
                      {labels["command.approve"]}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => act(task.id, "reject")} disabled={busy}>
                      {labels["common.cancel"]}
                    </Button>
                  </>
                ) : null}
                {task.status === "queued" || task.status === "planned" ? (
                  <Button size="sm" variant="accent" onClick={() => act(task.id, "run")} disabled={busy}>
                    {labels["command.run"]}
                  </Button>
                ) : null}
              </div>
              {task.status === "approval_required" ? (
                <p className="text-xs text-muted-foreground">{labels["command.approvalNote"]}</p>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
