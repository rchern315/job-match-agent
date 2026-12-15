import type { SearchIntent } from "@/lib/agent/intent";
import type { JobInput, WatchedCompany } from "@/lib/types";

// Public job boards that companies publish through their applicant tracking system.
// These are free, official APIs meant for exactly this kind of use.

function stripHtml(html: string) {
  return html
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/<(br|\/p|\/li|\/h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Cheap first pass so we only send likely jobs to Claude:
// at least one word of the search phrase has to appear in the title.
function titleMatches(title: string, keywords: string) {
  const words = keywords.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const t = title.toLowerCase();
  return words.length === 0 || words.some((w) => t.includes(w));
}

async function greenhouse(slug: string): Promise<JobInput[]> {
  const res = await fetch(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs?content=true`, {
    cache: "no-store",
  });
  if (!res.ok) return [];
  const body = (await res.json()) as {
    jobs?: { id: number; title: string; location?: { name?: string }; absolute_url?: string; updated_at?: string; content?: string; company_name?: string }[];
  };
  return (body.jobs ?? []).map((j) => {
    const location = j.location?.name ?? null;
    return {
      source: "greenhouse" as const,
      external_id: `${slug}:${j.id}`,
      title: j.title,
      company: j.company_name ?? slug,
      location,
      remote: location ? /remote/i.test(location) : null,
      description: stripHtml(j.content ?? ""),
      apply_url: j.absolute_url ?? null,
      publisher: "Company site",
      posted_at: j.updated_at ?? null,
      salary_min: null,
      salary_max: null,
    };
  });
}

async function lever(slug: string): Promise<JobInput[]> {
  const res = await fetch(`https://api.lever.co/v0/postings/${encodeURIComponent(slug)}?mode=json`, { cache: "no-store" });
  if (!res.ok) return [];
  const body = (await res.json()) as {
    id: string;
    text: string;
    categories?: { location?: string };
    workplaceType?: string;
    hostedUrl?: string;
    applyUrl?: string;
    createdAt?: number;
    descriptionPlain?: string;
    additionalPlain?: string;
    lists?: { text: string; content: string }[];
    salaryRange?: { min?: number; max?: number };
  }[];
  return (Array.isArray(body) ? body : []).map((j) => ({
    source: "lever" as const,
    external_id: `${slug}:${j.id}`,
    title: j.text,
    company: slug,
    location: j.categories?.location ?? null,
    remote: j.workplaceType ? j.workplaceType === "remote" : null,
    description: [
      j.descriptionPlain,
      ...(j.lists ?? []).map((l) => `${l.text}\n${stripHtml(l.content)}`),
      j.additionalPlain,
    ]
      .filter(Boolean)
      .join("\n\n"),
    apply_url: j.applyUrl ?? j.hostedUrl ?? null,
    publisher: "Company site",
    posted_at: j.createdAt ? new Date(j.createdAt).toISOString() : null,
    salary_min: j.salaryRange?.min ?? null,
    salary_max: j.salaryRange?.max ?? null,
  }));
}

export async function searchCompanyBoards(companies: WatchedCompany[], intent: SearchIntent): Promise<JobInput[]> {
  const results = await Promise.allSettled(
    companies.map((c) => (c.ats === "greenhouse" ? greenhouse(c.slug) : lever(c.slug))),
  );
  return results
    .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    .filter((j) => j.description && titleMatches(j.title, intent.keywords))
    .filter((j) => !intent.remote_only || j.remote !== false);
}
