import { z } from "zod";

export const planStepSchema = z.object({
  tool: z.string().min(1),
  args: z.record(z.string(), z.unknown()).default({}),
});

export const planSchema = z.object({
  summary: z.string().min(1).max(500),
  steps: z.array(planStepSchema).min(1).max(8),
});

export type PlanStep = z.infer<typeof planStepSchema>;
export type Plan = z.infer<typeof planSchema>;

export const parsePlan = (raw: string): Plan => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("The model did not return JSON");
  }
  const result = planSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(
      `The plan is not usable: ${result.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`,
    );
  }
  return result.data;
};

export const PLAN_PROMPT = `You are the planning stage of a business operations system.
Return JSON only, with this shape: {"summary": string, "steps": [{"tool": string, "args": object}]}.
Rules:
- Use only the tools listed. Never invent a tool.
- One step per intended action, in the order they should run.
- Do not claim anything happened. You are planning, not executing.
- If the request needs information you do not have, plan the read step that fetches it.`;
