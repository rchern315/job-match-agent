import { NextResponse } from "next/server";
import { tailorForJob } from "@/lib/agent/tailor";
import { requireUser } from "@/lib/supabase/server";
import { ResumeProfile, type JobRow } from "@/lib/types";

export const maxDuration = 180;

// Writes (or rewrites) the tailored resume and cover letter for one match.
// An optional instruction lets the user steer it in plain words: "lean on the WAF work".
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { instruction?: string };
  const instruction = body.instruction?.trim().slice(0, 500) || undefined;

  // Row-level security means this only finds the user's own match.
  const { data: match } = await supabase.from("matches").select("id, jobs(*)").eq("id", id).single();
  if (!match?.jobs) return NextResponse.json({ error: "Match not found." }, { status: 404 });

  const { data: profileRow } = await supabase.from("profiles").select("resume_text, resume_profile").eq("id", user.id).single();
  const profile = ResumeProfile.safeParse(profileRow?.resume_profile);
  if (!profile.success || !profileRow?.resume_text) {
    return NextResponse.json({ error: "Add your resume on the Profile page first." }, { status: 400 });
  }

  try {
    const job = (Array.isArray(match.jobs) ? match.jobs[0] : match.jobs) as JobRow;
    const tailored = await tailorForJob({ resumeText: profileRow.resume_text, profile: profile.data, job, instruction });

    const { data, error } = await supabase
      .from("matches")
      .update({
        tailored_resume: tailored.resume_markdown,
        cover_letter: tailored.cover_letter,
        changes: tailored.changes,
        status: "tailored",
      })
      .eq("id", id)
      .select("tailored_resume, cover_letter, changes, status")
      .single();
    if (error) throw error;
    return NextResponse.json(data);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Tailoring failed." }, { status: 500 });
  }
}
