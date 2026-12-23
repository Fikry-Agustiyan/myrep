import { describe, expect, it } from "vitest";
import {
  isEnvMutasiE2eAdminLokal,
  isUrlSupabaseLokal,
  pastikanEnvMutasiE2eAdminLokal,
} from "../e2e/helper-supabase-lokal";

const envLokal = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
  DATABASE_URL_MIGRASI: "postgres://postgres:postgres@127.0.0.1:54322/postgres",
  SUPABASE_SERVICE_ROLE_KEY: "kunci-uji-lokal",
};

describe("isUrlSupabaseLokal", () => {
  it("harus menerima HTTP loopback persis ketika stack Supabase lokal dipakai", () => {
    expect(isUrlSupabaseLokal("http://127.0.0.1:54321")).toBe(true);
    expect(isUrlSupabaseLokal("http://localhost:54321")).toBe(true);
    expect(isUrlSupabaseLokal("http://[::1]:54321")).toBe(true);
  });

  it("harus menolak substring loopback pada host remote ketika URL menyerupai lokal", () => {
    expect(isUrlSupabaseLokal("https://127.0.0.1.evil.example")).toBe(false);
    expect(isUrlSupabaseLokal("http://127.0.0.1.evil.example")).toBe(false);
    expect(isUrlSupabaseLokal("http://evil.example/127.0.0.1")).toBe(false);
    expect(isUrlSupabaseLokal("http://evil.example?host=127.0.0.1")).toBe(false);
    expect(isUrlSupabaseLokal("https://127.0.0.1:54321")).toBe(false);
    expect(isUrlSupabaseLokal("bukan-url")).toBe(false);
    expect(isUrlSupabaseLokal(undefined)).toBe(false);
  });
});

describe("isEnvMutasiE2eAdminLokal", () => {
  it("harus menerima Supabase, database aplikasi, database migrasi, dan service role pada stack loopback yang sama", () => {
    expect(isEnvMutasiE2eAdminLokal(envLokal)).toBe(true);
    expect(
      isEnvMutasiE2eAdminLokal({
        ...envLokal,
        NEXT_PUBLIC_SUPABASE_URL: "http://[::1]:54321",
        DATABASE_URL: "postgresql://postgres:postgres@[::1]:54322/postgres",
        DATABASE_URL_MIGRASI: "postgresql://postgres:postgres@[::1]:54322/postgres",
        PLAYWRIGHT_BASE_URL: "http://localhost:3000",
      })
    ).toBe(true);
  });

  it("harus menolak env campuran lokal dan remote sebelum mutasi E2E admin", () => {
    const daftarEnvCampuran = [
      { ...envLokal, NEXT_PUBLIC_SUPABASE_URL: "https://proyek.supabase.co" },
      {
        ...envLokal,
        DATABASE_URL: "postgresql://postgres:postgres@db.proyek.supabase.co:5432/postgres",
      },
      {
        ...envLokal,
        DATABASE_URL_MIGRASI: "postgresql://postgres:postgres@127.0.0.1.evil.example:5432/postgres",
      },
      {
        ...envLokal,
        DATABASE_URL_MIGRASI:
          "postgresql://postgres:postgres@evil.example:5432/postgres?host=127.0.0.1",
      },
      {
        ...envLokal,
        DATABASE_URL:
          "postgresql://postgres:postgres@127.0.0.1:54322/postgres?host=db.proyek.supabase.co",
      },
      {
        ...envLokal,
        DATABASE_URL_MIGRASI:
          "postgresql://postgres:postgres@127.0.0.1:54322/postgres?hostaddr=203.0.113.10",
      },
      { ...envLokal, PLAYWRIGHT_BASE_URL: "https://myrep-rose.vercel.app" },
      { ...envLokal, SUPABASE_SERVICE_ROLE_KEY: " " },
      { ...envLokal, DATABASE_URL: undefined },
    ];

    for (const env of daftarEnvCampuran) {
      expect(isEnvMutasiE2eAdminLokal(env)).toBe(false);
      expect(() => pastikanEnvMutasiE2eAdminLokal(env)).toThrow(/Mutasi E2E admin ditolak/);
    }
  });

  it("harus menolak host loopback database yang berbeda dari host Supabase", () => {
    expect(
      isEnvMutasiE2eAdminLokal({
        ...envLokal,
        DATABASE_URL: "postgresql://postgres:postgres@localhost:54322/postgres",
      })
    ).toBe(false);
    expect(
      isEnvMutasiE2eAdminLokal({
        ...envLokal,
        DATABASE_URL_MIGRASI: "postgresql://postgres:postgres@[::1]:54322/postgres",
      })
    ).toBe(false);
  });
});
