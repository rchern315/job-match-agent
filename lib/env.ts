// Reads required environment variables and fails loudly when one is missing,
// so a misconfigured deploy shows a clear error instead of odd behavior.
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

export const env = {
  supabaseUrl: () => required("NEXT_PUBLIC_SUPABASE_URL"),
  supabasePublishableKey: () => required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
  supabaseSecretKey: () => required("SUPABASE_SECRET_KEY"),
  anthropicKey: () => required("ANTHROPIC_API_KEY"),
  rapidApiKey: () => process.env.RAPIDAPI_KEY || null,
  cronSecret: () => required("CRON_SECRET"),
  dailySearchLimit: () => Number(process.env.DAILY_SEARCH_LIMIT || 10),
};
