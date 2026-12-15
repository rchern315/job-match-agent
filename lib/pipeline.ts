import type { SupabaseClient } from "@supabase/supabase-js";
import { parseSearchIntent, type SearchIntent } from "@/lib/agent/intent";
import { scoreJob } from "@/lib/agent/score";
import { env } from "@/lib/env";
import { searchCompanyBoards } from "@/lib/jobs/company-boards";
import { searchJSearch } from "@/lib/jobs/jsearch";
import { readPreferences, ResumeProfile, type JobInput } from "@/lib/types";

// Most jobs scored per search. Each score is one Claude call, so this caps cost and time.
const MAX_TO_SCORE = 15;
const CONCURRENCY = 4;

export class SearchLimitError extends Error {}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>) {
  const results: PromiseSettledResult<R>[] = [];
  for (let i = 0; i < items.length; i += limit) {
    results.push(...(await Promise.allSettled(items.slice(i, i + limit).map(fn))));
  }
  return results;
}

function salaryOk(job: JobInput, intent: SearchIntent) {
  if (!intent.min_salary) return true;
  const top = job.salary_max ?? job.salary_min;
  return top == null || top >= intent.min_salary; // unknown salary: keep it, let the user decide
}

// The whole agent loop for one user: understand the request, find jobs, score the new ones.
// `admin` is the secret-key client, because jobs are shared and matches are written for the user.
export async function runSearch(admin: SupabaseClient, userId: string, query: string) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await admin
    .from("searches")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since);
  if ((count ?? 0) >= env.dailySearchLimit()) {
    throw new SearchLimitError("You've hit today's search limit. Your matches are saved, and you can search again tomorrow.");
  }

  const { data: profileRow, error: profileError } = await admin
    .from("profiles")
    .select("resume_profile, preferences")
    .eq("id", userId)
    .single();
  if (profileError || !profileRow) throw new Error("Profile not found.");
  const profile = ResumeProfile.safeParse(profileRow.resume_profile);
  if (!profile.success) throw new Error("Add your resume on the Profile page first, so I have something to match against.");
  const prefs = readPreferences(profileRow.preferences);

  // Nothing to search: say so plainly instead of running the search and finding nothing.
  if (!env.rapidApiKey() && prefs.watched_companies.length === 0) {
    throw new Error(
      "There's nowhere to search yet. Add a few companies under \"Companies to watch\" on your Profile page, or add a RapidAPI key for JSearch to search job sites like LinkedIn and Indeed.",
    );
  }

  const intent = await parseSearchIntent(query, prefs);

  const [fromJSearch, fromBoards] = await Promise.all([
    searchJSearch(intent).catch((e) => {
      console.error("JSearch failed", e);
      return [] as JobInput[];
    }),
    searchCompanyBoards(prefs.watched_companies, intent),
  ]);
  // One entry per listing: a batch upsert fails if the same job appears twice.
  const unique = new Map<string, JobInput>();
  for (const j of [...fromJSearch, ...fromBoards]) {
    if (salaryOk(j, intent)) unique.set(`${j.source}|${j.external_id}`, j);
  }
  const found = [...unique.values()];

  const { data: search, error: searchError } = await admin
    .from("searches")
    .insert({ user_id: userId, query_text: query, intent, jobs_found: found.length })
    .select("id")
    .single();
  if (searchError || !search) throw searchError ?? new Error("Couldn't save the search.");

  if (found.length === 0) return { searchId: search.id, intent, found: 0, scored: 0 };

  // Save the listings (shared across users) and get their ids back.
  const { data: jobs, error: jobsError } = await admin
    .from("jobs")
    .upsert(found, { onConflict: "source,external_id" })
    .select("id, source, external_id");
  if (jobsError || !jobs) throw jobsError ?? new Error("Couldn't save the job listings.");

  // Skip jobs this user already has a score for.
  const ids = jobs.map((j) => j.id);
  const { data: existing } = await admin.from("matches").select("job_id").eq("user_id", userId).in("job_id", ids);
  const seen = new Set((existing ?? []).map((m) => m.job_id));

  const byKey = new Map(found.map((j) => [`${j.source}|${j.external_id}`, j]));
  const toScore = jobs
    .filter((j) => !seen.has(j.id))
    .slice(0, MAX_TO_SCORE)
    .map((j) => ({ id: j.id, job: byKey.get(`${j.source}|${j.external_id}`)! }))
    .filter((j) => j.job);

  const scored = await mapLimit(toScore, CONCURRENCY, async ({ id, job }) => ({
    job_id: id,
    ...(await scoreJob(profile.data, job, intent)),
  }));

  const rows = scored
    .filter((r): r is PromiseFulfilledResult<{ job_id: string; score: number; summary: string; strengths: string[]; gaps: string[] }> => r.status === "fulfilled")
    .map((r) => ({ user_id: userId, search_id: search.id, ...r.value }));
  scored.filter((r) => r.status === "rejected").forEach((r) => console.error("Scoring failed", (r as PromiseRejectedResult).reason));

  if (rows.length) {
    const { error } = await admin.from("matches").upsert(rows, { onConflict: "user_id,job_id", ignoreDuplicates: true });
    if (error) throw error;
  }
  await admin.from("searches").update({ jobs_scored: rows.length }).eq("id", search.id);

  return { searchId: search.id, intent, found: found.length, scored: rows.length };
}
