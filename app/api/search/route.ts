import { NextResponse } from "next/server";
import { runSearch, SearchLimitError } from "@/lib/pipeline";
import { createAdminClient, requireUser } from "@/lib/supabase/server";

// Finding and scoring up to 15 jobs takes a while.
export const maxDuration = 300;

export async function POST(request: Request) {
  const { user } = await requireUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { query?: string };
  const query = (body.query ?? "").trim();
  if (query.length < 3 || query.length > 500) {
    return NextResponse.json({ error: "Tell me what kind of job you're looking for." }, { status: 400 });
  }

  try {
    const result = await runSearch(createAdminClient(), user.id, query);
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof SearchLimitError) return NextResponse.json({ error: e.message }, { status: 429 });
    console.error(e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Search failed." }, { status: 500 });
  }
}
