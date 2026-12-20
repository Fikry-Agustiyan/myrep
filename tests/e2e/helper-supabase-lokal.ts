const HOST_LOOPBACK = new Set(["127.0.0.1", "localhost", "::1"]);

function normalisasiHostname(hostname: string): string {
  return hostname.replace(/^\[|\]$/g, "").toLowerCase();
}

function ambilHostnameLoopback(
  nilai: string | undefined,
  protokol: readonly string[],
  tolakQuery = false
): string | null {
  if (!nilai) {
    return null;
  }
  try {
    const url = new URL(nilai);
    const hostname = normalisasiHostname(url.hostname);
    if (tolakQuery && (url.search || url.hash)) {
      return null;
    }
    return protokol.includes(url.protocol) && HOST_LOOPBACK.has(hostname) ? hostname : null;
  } catch {
    return null;
  }
}

export function isUrlSupabaseLokal(nilai: string | undefined): boolean {
  return ambilHostnameLoopback(nilai, ["http:"]) !== null;
}

export function isEnvMutasiE2eAdminLokal(
  sumber: Record<string, string | undefined> = process.env
): boolean {
  const hostSupabase = ambilHostnameLoopback(sumber.NEXT_PUBLIC_SUPABASE_URL, ["http:"]);
  const hostDatabase = ambilHostnameLoopback(
    sumber.DATABASE_URL,
    ["postgres:", "postgresql:"],
    true
  );
  const hostDatabaseMigrasi = ambilHostnameLoopback(
    sumber.DATABASE_URL_MIGRASI,
    ["postgres:", "postgresql:"],
    true
  );
  const hostAplikasi = sumber.PLAYWRIGHT_BASE_URL
    ? ambilHostnameLoopback(sumber.PLAYWRIGHT_BASE_URL, ["http:"])
    : hostSupabase;

  return Boolean(
    hostSupabase &&
    hostDatabase === hostSupabase &&
    hostDatabaseMigrasi === hostSupabase &&
    hostAplikasi &&
    sumber.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

export function pastikanEnvMutasiE2eAdminLokal(
  sumber: Record<string, string | undefined> = process.env
): void {
  if (!isEnvMutasiE2eAdminLokal(sumber)) {
    throw new Error(
      "Mutasi E2E admin ditolak karena Supabase, database, aplikasi, atau service role bukan stack lokal yang sama"
    );
  }
}
