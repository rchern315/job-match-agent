import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { runSearch } from "@/lib/pipeline";
import { createAdminClient } from "@/lib/supabase/server";

export const maxDuration = 300;

// Vercel calls this once a day (see vercel.json) and re-runs each user's saved
// daily search, so new matches are waiting when they log in.
export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${env.cronSecret()}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: users, error } = await admin
    .from("profiles")
    .select("id, preferences")
    .not("preferences->>daily_query", "is", null);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const results = [];
  for (const u of users ?? []) {
    const query = (u.preferences as { daily_query?: string | null })?.daily_query;
    if (!query) continue;
    try {
      const r = await runSearch(admin, u.id, query);
      results.push({ user: u.id, scored: r.scored });
    } catch (e) {
      results.push({ user: u.id, error: e instanceof Error ? e.message : String(e) });
    }
  }
  return NextResponse.json({ ran: results.length, results });
}
