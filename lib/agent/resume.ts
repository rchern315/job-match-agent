import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { ai, MODELS } from "@/lib/ai";
import { ResumeProfile } from "@/lib/types";

const ResumeExtraction = z.object({
  profile: ResumeProfile,
  plain_text: z.string().describe("The full resume as plain text, word for word, keeping section order"),
});

const INSTRUCTIONS = `Read this resume and return:
1. "profile": a structured version of it.
2. "plain_text": the whole resume as plain text, word for word.

Rules:
- Use only what the resume says. Never add, guess or embellish a skill, title, date, number or result.
- If something isn't in the resume, use null or an empty list.
- Keep the person's own wording for highlights.`;

// Accepts either a PDF (sent to Claude as a document) or resume text (pasted, or pulled from a .docx).
export async function extractResume(input: { pdfBase64: string } | { text: string }) {
  const content =
    "pdfBase64" in input
      ? [
          {
            type: "document" as const,
            source: { type: "base64" as const, media_type: "application/pdf" as const, data: input.pdfBase64 },
          },
          { type: "text" as const, text: INSTRUCTIONS },
        ]
      : [{ type: "text" as const, text: `${INSTRUCTIONS}\n\n<resume>\n${input.text}\n</resume>` }];

  const message = await ai().messages.parse({
    model: MODELS.writer,
    max_tokens: 8000,
    messages: [{ role: "user", content }],
    output_config: { format: zodOutputFormat(ResumeExtraction) },
  });

  if (!message.parsed_output) throw new Error("Couldn't read that resume. Try a PDF or paste the text.");
  return message.parsed_output;
}
