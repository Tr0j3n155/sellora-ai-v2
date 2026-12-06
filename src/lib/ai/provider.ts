export type AiMessage = { role: "system" | "user"; content: string };

export type AiUsage = { promptTokens: number; completionTokens: number; costUsd: number };

export type AiResult = { text: string; model: string; usage: AiUsage; latencyMs: number };

export interface AiProvider {
  readonly name: string;
  complete(input: { messages: AiMessage[]; model?: string; maxTokens?: number }): Promise<AiResult>;
}

export type AiProviderName = "mock" | "openai" | "anthropic" | "google";

export const estimateCost = (model: string, promptTokens: number, completionTokens: number): number => {
  const prices: Record<string, { input: number; output: number }> = {
    "gpt-4o-mini": { input: 0.15, output: 0.6 },
    "gpt-4o": { input: 2.5, output: 10 },
  };
  const price = prices[model] ?? { input: 0, output: 0 };
  return (promptTokens / 1_000_000) * price.input + (completionTokens / 1_000_000) * price.output;
};
