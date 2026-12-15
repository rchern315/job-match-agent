import Link from "next/link";
import { SearchBox } from "@/components/SearchBox";
import { ScoreBadge } from "@/components/ScoreBadge";
import { requireUser } from "@/lib/supabase/server";
import { readPreferences, type MatchRow } from "@/lib/types";

const STATUS_LABEL: Record<MatchRow["status"], string> = {
  new: "New",
  tailored: "Ready to review",
  approved: "Approved",
  applied: "Applied",
  skipped: "Skipped",
};

export default async function Dashboard() {
  const { supabase, user } = await requireUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("resume_profile, preferences")
    .eq("id", user!.id)
    .single();
  const prefs = readPreferences(profile?.preferences);

  const { data } = await supabase
    .from("matches")
    .select("id, score, summary, status, created_at, jobs(title, company, location, remote, publisher)")
    .neq("status", "skipped")
    .order("score", { ascending: false })
    .limit(200);
  const matches = (data ?? []) as unknown as (MatchRow & { jobs: MatchRow["jobs"] })[];
  const good = matches.filter((m) => m.score >= prefs.match_threshold);
  const below = matches.length - good.length;

  return (
    <div className="space-y-8">
      {!profile?.resume_profile && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm">
          Start by adding your resume on the <Link href="/profile" className="font-medium underline">Profile page</Link>.
          Every match is scored against it.
        </div>
      )}

      <SearchBox disabled={!profile?.resume_profile} />

      <section>
        <h2 className="text-lg font-semibold">
          Your matches <span className="font-normal text-stone-500">({prefs.match_threshold}% or better)</span>
        </h2>
        {good.length === 0 ? (
          <p className="mt-3 text-stone-600">No matches yet. Try a search above.</p>
        ) : (
          <ul className="mt-4 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
            {good.map((m) => (
              <li key={m.id}>
                <Link href={`/matches/${m.id}`} className="flex items-start gap-4 p-4 hover:bg-stone-50">
                  <ScoreBadge score={m.score} />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{m.jobs?.title}</div>
                    <div className="text-sm text-stone-600">
                      {m.jobs?.company}
                      {m.jobs?.location ? ` · ${m.jobs.location}` : ""}
                      {m.jobs?.remote ? " · Remote" : ""}
                      {m.jobs?.publisher ? ` · via ${m.jobs.publisher}` : ""}
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-stone-700">{m.summary}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-stone-100 px-2 py-1 text-xs text-stone-600">
                    {STATUS_LABEL[m.status]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {below > 0 && (
          <p className="mt-3 text-sm text-stone-500">
            {below} more job{below === 1 ? "" : "s"} scored below {prefs.match_threshold}% and {below === 1 ? "is" : "are"} hidden.
            You can change the cutoff on your Profile page.
          </p>
        )}
      </section>
    </div>
  );
}
