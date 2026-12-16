import type { SearchIntent } from "@/lib/agent/intent";
import { env } from "@/lib/env";
import type { JobInput } from "@/lib/types";

// JSearch (on RapidAPI) searches Google for Jobs, which covers postings from LinkedIn,
// Indeed, Glassdoor, ZipRecruiter and company career sites. Each result keeps a link
// back to where it was posted. We never scrape LinkedIn directly.
const HOST = "jsearch.p.rapidapi.com";

interface JSearchJob {
  job_id: string;
  job_title: string;
  employer_name: string;
  job_city?: string | null;
  job_state?: string | null;
  job_country?: string | null;
  job_is_remote?: boolean | null;
  job_description?: string | null;
  job_apply_link?: string | null;
  job_publisher?: string | null;
  job_posted_at_datetime_utc?: string | null;
  job_min_salary?: number | null;
  job_max_salary?: number | null;
}

export async function searchJSearch(intent: SearchIntent): Promise<JobInput[]> {
  const key = env.rapidApiKey();
  if (!key) return [];

  const query = intent.location && !intent.remote_only ? `${intent.keywords} in ${intent.location}` : intent.keywords;
  const params = new URLSearchParams({
    query,
    num_pages: "2",
    country: "us",
    date_posted: intent.date_posted,
  });
  if (intent.remote_only) params.set("work_from_home", "true");

  // JSearch v5 moved job search to /search-v2 (cursor-based); older plans still use /search.
  // Try the current path first and fall back if this account doesn't have it.
  const headers = { "x-rapidapi-key": key, "x-rapidapi-host": HOST };
  let res = await fetch(`https://${HOST}/search-v2?${params}`, { headers, cache: "no-store" });
  if (res.status === 404) {
    params.set("page", "1");
    res = await fetch(`https://${HOST}/search?${params}`, { headers, cache: "no-store" });
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`JSearch returned ${res.status}: ${detail.slice(0, 200)}`);
  }
  const body = (await res.json()) as { data?: JSearchJob[] | { jobs?: JSearchJob[] } };
  const list = Array.isArray(body.data) ? body.data : (body.data?.jobs ?? []);

  return list
    .filter((j) => j.job_id && j.job_title && j.job_description)
    .map((j) => ({
      source: "jsearch" as const,
      external_id: j.job_id,
      title: j.job_title,
      company: j.employer_name ?? "Unknown company",
      location: [j.job_city, j.job_state, j.job_country].filter(Boolean).join(", ") || null,
      remote: j.job_is_remote ?? null,
      description: j.job_description ?? "",
      apply_url: j.job_apply_link ?? null,
      publisher: j.job_publisher ?? null,
      posted_at: j.job_posted_at_datetime_utc ?? null,
      salary_min: j.job_min_salary ?? null,
      salary_max: j.job_max_salary ?? null,
    }));
}
