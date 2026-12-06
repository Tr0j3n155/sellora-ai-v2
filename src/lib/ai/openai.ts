import type { AiMessage, AiProvider, AiResult } from "./provider";
import { estimateCost } from "./provider";

export class OpenAiProvider implements AiProvider {
  readonly name = "openai";

  constructor(private readonly apiKey: string) {}

  async complete(input: { messages: AiMessage[]; model?: string; maxTokens?: number }): Promise<AiResult> {
    const model = input.model ?? "gpt-4o-mini";
    const started = Date.now();
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({
        model,
        messages: input.messages,
        max_tokens: input.maxTokens ?? 800,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) throw new Error(`OpenAI request failed: ${response.status}`);

    const body = (await response.json()) as {
      choices: { message: { content: string } }[];
      usage?: { prompt_tokens: number; completion_tokens: number };
    };
    const promptTokens = body.usage?.prompt_tokens ?? 0;
    const completionTokens = body.usage?.completion_tokens ?? 0;

    return {
      text: body.choices[0]?.message.content ?? "",
      model,
      usage: { promptTokens, completionTokens, costUsd: estimateCost(model, promptTokens, completionTokens) },
      latencyMs: Date.now() - started,
    };
  }
}
