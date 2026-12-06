import type { AiProvider } from "./provider";
import { MockProvider } from "./mock";
import { OpenAiProvider } from "./openai";

export const getAiProvider = (): AiProvider => {
  const configured = process.env.AI_PROVIDER ?? "mock";
  if (configured === "openai") {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error("AI_PROVIDER=openai but OPENAI_API_KEY is not set");
    return new OpenAiProvider(key);
  }
  if (configured === "anthropic" || configured === "google") {
    throw new Error(`AI_PROVIDER=${configured} is selected but that adapter is not implemented yet. Use mock or openai.`);
  }
  return new MockProvider();
};
