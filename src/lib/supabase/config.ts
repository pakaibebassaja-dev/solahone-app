export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

  const isConfigured =
    url.length > 0 &&
    anonKey.length > 0 &&
    (url.startsWith("https://") || url.startsWith("http://")) &&
    !url.includes("your-project-ref") &&
    !anonKey.includes("your-supabase-anon-key");

  return { url, anonKey, isConfigured };
}
