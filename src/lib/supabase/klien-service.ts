import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getEnvPublik } from "@/lib/env-publik";
import { getEnvServer } from "@/lib/env-server";

export function buatKlienSupabaseService() {
  const { NEXT_PUBLIC_SUPABASE_URL } = getEnvPublik();
  const { SUPABASE_SERVICE_ROLE_KEY } = getEnvServer();

  return createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
