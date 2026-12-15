import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { ai, MODELS } from "@/lib/ai";
import type { Preferences } from "@/lib/types";

export const SearchIntent = z.object({
  keywords: z.string().describe("Short job-board search phrase, e.g. 'cloud security engineer'"),
  location: z.string().nullable().describe("City, state or country, or null for anywhere"),
  remote_only: z.boolean(),
  min_salary: z.number().nullable().describe("Yearly USD minimum, or null"),
  date_posted: z.enum(["today", "3days", "week", "month", "all"]),
  must_have: z.array(z.string()).describe("Hard requirements the user stated, in their words"),
  avoid: z.array(z.string()).describe("Things the user said to exclude, e.g. companies or travel"),
});
export type SearchIntent = z.infer<typeof SearchIntent>;

// Turns "find me remote cloud security roles paying 130k+" into search parameters.
// The user's saved preferences fill in anything the request leaves out.
export async function parseSearchIntent(query: string, prefs: Preferences): Promise<SearchIntent> {
  const message = await ai().messages.parse({
    model: MODELS.fast,
    max_tokens: 1000,
    messages: [
      {
        role: "user",
        content: `Turn this job search request into search parameters.

Request: ${JSON.stringify(query)}

The user's saved preferences (use them only where the request doesn't say otherwise):
${JSON.stringify({
  target_roles: prefs.target_roles,
  locations: prefs.locations,
  remote_only: prefs.remote_only,
  min_salary: prefs.min_salary,
})}

If the request doesn't mention how recent, use "week".`,
      },
    ],
    output_config: { format: zodOutputFormat(SearchIntent) },
  });

  if (!message.parsed_output) throw new Error("Couldn't understand that search. Try rephrasing it.");
  return message.parsed_output;
}
