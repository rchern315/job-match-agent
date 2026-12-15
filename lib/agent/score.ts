import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { ai, clip, MODELS } from "@/lib/ai";
import type { SearchIntent } from "@/lib/agent/intent";
import type { JobInput, ResumeProfile } from "@/lib/types";

export const MatchScore = z.object({
  score: z.number().describe("0-100: how well this person fits this job today"),
  summary: z.string().describe("One or two plain sentences a job seeker can skim"),
  strengths: z.array(z.string()).describe("Requirements they clearly meet, each tied to resume evidence"),
  gaps: z.array(z.string()).describe("Requirements they don't show evidence for"),
});
export type MatchScore = z.infer<typeof MatchScore>;

const RUBRIC = `Score how well this candidate fits this job, from 0 to 100.

Weigh it like a careful recruiter:
- Must-have requirements (skills, years, certifications, clearance, location) count most.
  A missing must-have caps the score at 60.
- Nice-to-haves add a little.
- Seniority that's far too low or far too high lowers the score.
- Anything in the user's "avoid" list caps the score at 40.

Only count what the resume shows. Don't assume skills it doesn't mention.
70 or more means "worth applying". 85 or more means "strong fit".
Write the summary, strengths and gaps for the job seeker, in plain words.`;

export async function scoreJob(profile: ResumeProfile, job: JobInput, intent: SearchIntent | null): Promise<MatchScore> {
  const message = await ai().messages.parse({
    model: MODELS.fast,
    max_tokens: 1200,
    system: RUBRIC,
    messages: [
      {
        role: "user",
        content: `<candidate>\n${JSON.stringify(profile)}\n</candidate>

<job>
Title: ${job.title}
Company: ${job.company}
Location: ${job.location ?? "not listed"}${job.remote ? " (remote)" : ""}
${clip(job.description)}
</job>
${intent ? `\n<search_request>\nMust have: ${intent.must_have.join("; ") || "none"}\nAvoid: ${intent.avoid.join("; ") || "none"}\n</search_request>` : ""}`,
      },
    ],
    output_config: { format: zodOutputFormat(MatchScore) },
  });

  const result = message.parsed_output;
  if (!result) throw new Error(`Couldn't score ${job.title} at ${job.company}`);
  return { ...result, score: Math.max(0, Math.min(100, Math.round(result.score))) };
}
