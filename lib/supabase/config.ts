// The two public Supabase settings, cleaned up. Values pasted into a hosting
// dashboard sometimes pick up spaces, line breaks or quotes, which make Supabase
// reject the URL. These must be written out as process.env.NEXT_PUBLIC_... so
// Next.js can build them into the browser code.
function clean(value: string | undefined) {
  return (value ?? "").trim().replace(/^["']|["']$/g, "");
}

export const supabaseUrl = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
export const supabasePublishableKey = clean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

export function supabaseConfigProblem(): string | null {
  if (!supabaseUrl) return "NEXT_PUBLIC_SUPABASE_URL is missing.";
  if (!/^https:\/\/[^/\s]+$/.test(supabaseUrl.replace(/\/$/, ""))) {
    return "NEXT_PUBLIC_SUPABASE_URL doesn't look like https://<project>.supabase.co.";
  }
  if (!supabasePublishableKey) return "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing.";
  return null;
}
