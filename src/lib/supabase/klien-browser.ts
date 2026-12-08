import { createBrowserClient } from "@supabase/ssr";
import { getEnvPublik } from "@/lib/env-publik";

export function buatKlienSupabaseBrowser() {
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } = getEnvPublik();
  return createBrowserClient(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
