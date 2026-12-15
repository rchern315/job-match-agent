import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { ai, clip, MODELS } from "@/lib/ai";
import type { JobRow, ResumeProfile } from "@/lib/types";

export const Tailored = z.object({
  resume_markdown: z.string().describe("The tailored resume in Markdown"),
  cover_letter: z.string().describe("A cover letter in plain text, under 300 words"),
  changes: z
    .array(
      z.object({
        change: z.string().describe("What was changed, e.g. 'Moved Azure WAF work to the top of the summary'"),
        source: z.string().describe("The exact resume line this change is based on"),
      }),
    )
    .describe("Every change made to the resume, with where it came from"),
});
export type Tailored = z.infer<typeof Tailored>;

const RULES = `You tailor a real person's resume and write a cover letter for one specific job.

The one rule that matters most: never invent anything. No new skills, tools, titles, employers,
dates, degrees, certifications, numbers or results. A person could lose a job offer over a made-up line.

What you may do:
- Reorder sections and bullets so the most relevant experience comes first.
- Reword bullets to use the job posting's terms, only where the meaning stays the same.
- Tighten or drop less relevant bullets.
- Rewrite the summary to point at this job, using only facts from the resume.

For every change, record what you changed and the resume line it came from.
If the person lacks something the job wants, leave it out. Don't paper over it.

Cover letter: warm and direct, in the first person, under 300 words, no clichés
("I am writing to express my interest..."). Mention the company and role by name and connect
two or three real experiences to what the job needs.`;

export async function tailorForJob(args: {
  resumeText: string;
  profile: ResumeProfile;
  job: JobRow;
  instruction?: string;
}): Promise<Tailored> {
  const { resumeText, profile, job, instruction } = args;
  const message = await ai().messages.parse({
    model: MODELS.writer,
    max_tokens: 8000,
    system: RULES,
    messages: [
      {
        role: "user",
        content: `<resume>\n${clip(resumeText, 20000)}\n</resume>

<structured_profile>\n${JSON.stringify(profile)}\n</structured_profile>

<job>
Title: ${job.title}
Company: ${job.company}
Location: ${job.location ?? "not listed"}
${clip(job.description)}
</job>
${instruction ? `\nThe job seeker asked for this, as long as it follows the rules: ${JSON.stringify(instruction)}` : ""}`,
      },
    ],
    output_config: { format: zodOutputFormat(Tailored) },
  });

  if (!message.parsed_output) throw new Error("Couldn't tailor the resume. Please try again.");
  return message.parsed_output;
}
