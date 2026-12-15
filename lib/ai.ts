import Anthropic from "@anthropic-ai/sdk";
import { env } from "@/lib/env";

// Haiku for the high-volume steps (reading searches, scoring every job),
// Sonnet for the writing the user will actually send.
export const MODELS = {
  fast: "claude-haiku-5-5",
  writer: "claude-sonnet-5-5",
} as const;

let client: Anthropic | null = null;

export function ai() {
  client ??= new Anthropic({ apiKey: env.anthropicKey() });
  return client;
}

// Job descriptions can be long; trim them so one posting can't blow up the cost.
export function clip(text: string, max = 12000) {
  return text.length > max ? `${text.slice(0, max)}\n[...trimmed]` : text;
}
