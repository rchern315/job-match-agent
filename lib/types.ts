import { z } from "zod";

// A company job board a user wants checked on every search.
export const WatchedCompany = z.object({
  ats: z.enum(["greenhouse", "lever"]),
  slug: z.string().min(1),
});
export type WatchedCompany = z.infer<typeof WatchedCompany>;

export const Preferences = z.object({
  target_roles: z.array(z.string()).default([]),
  locations: z.array(z.string()).default([]),
  remote_only: z.boolean().default(false),
  min_salary: z.number().nullable().default(null),
  match_threshold: z.number().min(50).max(95).default(70),
  watched_companies: z.array(WatchedCompany).default([]),
  daily_query: z.string().nullable().default(null), // re-run every morning when set
});
export type Preferences = z.infer<typeof Preferences>;

export function readPreferences(raw: unknown): Preferences {
  const parsed = Preferences.safeParse(raw ?? {});
  return parsed.success ? parsed.data : Preferences.parse({});
}

// What Claude pulls out of a resume. Everything here must come from the resume itself.
export const ResumeProfile = z.object({
  full_name: z.string(),
  headline: z.string().describe("One-line professional headline, from the resume's own wording"),
  location: z
    .string()
    .nullable()
    .default(null)
    .describe("Where the person lives or wants to work, as written in the resume (e.g. 'Reno, NV'), plus any remote preference it states"),
  summary: z.string(),
  years_experience: z.number().nullable(),
  skills: z.array(z.string()),
  experience: z.array(
    z.object({
      title: z.string(),
      company: z.string(),
      start: z.string().nullable(),
      end: z.string().nullable(),
      highlights: z.array(z.string()),
    }),
  ),
  education: z.array(z.string()),
  certifications: z.array(z.string()),
});
export type ResumeProfile = z.infer<typeof ResumeProfile>;

// A job listing from any source, before it's saved.
export interface JobInput {
  source: "jsearch" | "greenhouse" | "lever";
  external_id: string;
  title: string;
  company: string;
  location: string | null;
  remote: boolean | null;
  description: string;
  apply_url: string | null;
  publisher: string | null;
  posted_at: string | null;
  salary_min: number | null;
  salary_max: number | null;
}

export interface JobRow extends JobInput {
  id: string;
}

export interface MatchRow {
  id: string;
  user_id: string;
  job_id: string;
  score: number;
  summary: string;
  strengths: string[];
  gaps: string[];
  status: "new" | "tailored" | "approved" | "applied" | "skipped";
  tailored_resume: string | null;
  cover_letter: string | null;
  changes: { change: string; source: string }[] | null;
  created_at: string;
  jobs?: JobRow;
}
