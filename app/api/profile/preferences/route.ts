import { NextResponse } from "next/server";
import { Preferences } from "@/lib/types";
import { requireUser } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const { supabase, user } = await requireUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const parsed = Preferences.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Some settings didn't look right." }, { status: 400 });

  const { error } = await supabase.from("profiles").update({ preferences: parsed.data }).eq("id", user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ preferences: parsed.data });
}
