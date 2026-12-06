import type { AiProvider, AiResult } from "./provider";

/**
 * Deterministic provider. No network, so the whole command pipeline
 * (plan -> approval -> execution) is testable without a key.
 */
export class MockProvider implements AiProvider {
  readonly name = "mock";

  async complete(input: { messages: { role: string; content: string }[]; model?: string }): Promise<AiResult> {
    const started = Date.now();
    const command = input.messages.filter((m) => m.role === "user").at(-1)?.content ?? "";
    const text = JSON.stringify(this.plan(command));
    const promptTokens = Math.ceil(command.length / 4);
    return {
      text,
      model: "mock-deterministic",
      usage: { promptTokens, completionTokens: Math.ceil(text.length / 4), costUsd: 0 },
      latencyMs: Date.now() - started,
    };
  }

  private plan(command: string): { summary: string; steps: { tool: string; args: Record<string, unknown> }[] } {
    const lower = command.toLowerCase();
    const steps: { tool: string; args: Record<string, unknown> }[] = [];

    if (/(stock|inventory|متوفر|مخزون)/.test(lower)) steps.push({ tool: "lookup_inventory", args: {} });
    if (/(caption|post|content|منشور|بوست|محتوى)/.test(lower)) {
      steps.push({ tool: "generate_content_draft", args: { brief: command.slice(0, 280) } });
    }
    if (/(order|طلب|طلبات)/.test(lower)) steps.push({ tool: "summarize_orders", args: {} });
    if (steps.length === 0) steps.push({ tool: "generate_content_draft", args: { brief: command.slice(0, 280) } });

    return { summary: `Plan for: ${command.slice(0, 120)}`, steps };
  }
}
