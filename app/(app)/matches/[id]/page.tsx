import Link from "next/link";
import { notFound } from "next/navigation";
import { MatchReview } from "@/components/MatchReview";
import { ScoreBadge } from "@/components/ScoreBadge";
import { requireUser } from "@/lib/supabase/server";
import type { JobRow, MatchRow } from "@/lib/types";

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data } = await supabase.from("matches").select("*, jobs(*)").eq("id", id).single();
  if (!data?.jobs) notFound();

  const match = data as unknown as MatchRow;
  const job = (Array.isArray(data.jobs) ? data.jobs[0] : data.jobs) as JobRow;

  return (
    <div className="space-y-8">
      <Link href="/dashboard" className="text-sm text-stone-500 hover:underline">
        ← All matches
      </Link>

      <header className="flex items-start gap-4">
        <ScoreBadge score={match.score} />
        <div>
          <h1 className="text-2xl font-semibold">{job.title}</h1>
          <p className="text-stone-600">
            {job.company}
            {job.location ? ` · ${job.location}` : ""}
            {job.remote ? " · Remote" : ""}
            {job.publisher ? ` · via ${job.publisher}` : ""}
          </p>
          <p className="mt-2 text-stone-800">{match.summary}</p>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="font-semibold text-brand">Where you fit</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {match.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="font-semibold text-stone-700">What&apos;s missing</h2>
          {match.gaps.length ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {match.gaps.map((g, i) => (
                <li key={i}>{g}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-stone-600">Nothing major.</p>
          )}
        </div>
      </section>

      <MatchReview
        id={match.id}
        // Listings come from outside sources, so only allow ordinary web links.
        applyUrl={job.apply_url && /^https?:\/\//i.test(job.apply_url) ? job.apply_url : null}
        initial={{
          status: match.status,
          tailored_resume: match.tailored_resume,
          cover_letter: match.cover_letter,
          changes: match.changes,
        }}
      />

      <details className="rounded-xl border border-stone-200 bg-white p-5">
        <summary className="cursor-pointer font-semibold">Full job description</summary>
        <div className="mt-3 whitespace-pre-wrap text-sm text-stone-700">{job.description}</div>
      </details>
    </div>
  );
}
