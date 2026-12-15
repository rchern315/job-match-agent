import { PreferencesForm } from "@/components/PreferencesForm";
import { ResumeUpload } from "@/components/ResumeUpload";
import { requireUser } from "@/lib/supabase/server";
import { readPreferences, ResumeProfile } from "@/lib/types";

export default async function ProfilePage() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("profiles")
    .select("resume_profile, preferences")
    .eq("id", user!.id)
    .single();

  const parsed = ResumeProfile.safeParse(data?.resume_profile);
  const profile = parsed.success ? parsed.data : null;

  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-2xl font-semibold">Your resume</h1>
        <p className="mt-1 text-stone-600">
          Every job is scored against this, and tailored resumes only use what&apos;s in it.
        </p>
        <ResumeUpload hasResume={!!profile} />

        {profile && (
          <div className="mt-6 rounded-xl border border-stone-200 bg-white p-6">
            <div className="text-lg font-semibold">{profile.full_name}</div>
            <div className="text-stone-600">{profile.headline}</div>
            <p className="mt-3 text-sm text-stone-700">{profile.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.skills.map((s) => (
                <span key={s} className="rounded-full bg-brand-soft px-3 py-1 text-xs text-brand">
                  {s}
                </span>
              ))}
            </div>
            <ul className="mt-4 space-y-1 text-sm">
              {profile.experience.map((x, i) => (
                <li key={i}>
                  <span className="font-medium">{x.title}</span>, {x.company}
                  <span className="text-stone-500">
                    {" "}
                    {x.start ?? ""}
                    {x.end ? ` – ${x.end}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold">Search preferences</h2>
        <PreferencesForm initial={readPreferences(data?.preferences)} />
      </section>
    </div>
  );
}
