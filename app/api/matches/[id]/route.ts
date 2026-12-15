import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";

const Update = z.object({
  status: z.enum(["tailored", "approved", "applied", "skipped"]).optional(),
  tailored_resume: z.string().max(40000).optional(),
  cover_letter: z.string().max(10000).optional(),
});

// Saves the user's own edits to the documents, and moves a match through
// tailored → approved → applied (or skipped). Nothing is ever sent from here.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const parsed = Update.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That update didn't look right." }, { status: 400 });

  const { data, error } = await supabase
    .from("matches")
    .update(parsed.data)
    .eq("id", id)
    .select("id, status, tailored_resume, cover_letter")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
