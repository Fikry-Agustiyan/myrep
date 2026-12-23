import { describe, expect, it } from "vitest";
import { parseEnvPublik } from "@/lib/env-publik";
import { parseEnvServer } from "@/lib/env-server";
import { parseEnvAdminAwal, parseEnvDatabaseSkrip } from "@/lib/env-skrip";
import { buatResponsError, KODE_ERROR, PESAN_ERROR } from "@/lib/validasi/kode-error";

describe("Kode Error Terpusat", () => {
  it("harus mengembalikan kode dan pesan tanpa properti detail ketika detail tidak diberikan", () => {
    const hasil = buatResponsError(KODE_ERROR.DATA_TIDAK_VALID);

    expect(hasil).toEqual({
      kode: "DATA_TIDAK_VALID",
      pesan: PESAN_ERROR.DATA_TIDAK_VALID,
    });
    expect("detail" in hasil).toBe(false);
  });

  it("harus menyertakan properti detail ketika detail diberikan", () => {
    const hasil = buatResponsError(
      KODE_ERROR.EMAIL_ATAU_KATA_SANDI_SALAH,
      "Periksa kembali email dan kata sandi Anda."
    );

    expect(hasil).toEqual({
      kode: "EMAIL_ATAU_KATA_SANDI_SALAH",
      pesan: "Email atau kata sandi salah",
      detail: "Periksa kembali email dan kata sandi Anda.",
    });
  });
});

describe("Validasi Environment Lazy-Parse", () => {
  it("harus mengembalikan objek env publik ketika seluruh variabel publik valid", () => {
    const hasil = parseEnvPublik({
      NEXT_PUBLIC_SUPABASE_URL: "https://contoh-proyek.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-palsu-untuk-uji",
      NEXT_PUBLIC_SITE_URL: "https://www.myrepublic.co.id",
    });

    expect(hasil.NEXT_PUBLIC_SUPABASE_URL).toBe("https://contoh-proyek.supabase.co");
    expect(hasil.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe("anon-key-palsu-untuk-uji");
    expect(hasil.NEXT_PUBLIC_SITE_URL).toBe("https://www.myrepublic.co.id");
  });

  it("harus memakai alamat situs resmi ketika NEXT_PUBLIC_SITE_URL kosong", () => {
    const hasil = parseEnvPublik({
      NEXT_PUBLIC_SUPABASE_URL: "https://contoh-proyek.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-palsu-untuk-uji",
    });

    expect(hasil.NEXT_PUBLIC_SITE_URL).toBe("https://www.myrepublic.co.id");
  });

  it("harus menerima NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY sebagai fallback ketika NEXT_PUBLIC_SUPABASE_ANON_KEY kosong", () => {
    const dariKosong = parseEnvPublik({
      NEXT_PUBLIC_SUPABASE_URL: "https://contoh-proyek.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "publishable-key-palsu-untuk-uji",
      NEXT_PUBLIC_SITE_URL: "https://www.myrepublic.co.id",
    });

    expect(dariKosong.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe("publishable-key-palsu-untuk-uji");

    const dariUndefined = parseEnvPublik({
      NEXT_PUBLIC_SUPABASE_URL: "https://contoh-proyek.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "publishable-key-cadangan-untuk-uji",
      NEXT_PUBLIC_SITE_URL: "https://www.myrepublic.co.id",
    });

    expect(dariUndefined.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe("publishable-key-cadangan-untuk-uji");
  });

  it("harus melempar error dengan nama kunci tanpa membocorkan nilai ketika env publik tidak valid", () => {
    const nilaiRahasiaPalsu = "nilai-tidak-valid-palsu";

    expect(() =>
      parseEnvPublik({
        NEXT_PUBLIC_SUPABASE_URL: nilaiRahasiaPalsu,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
        NEXT_PUBLIC_SITE_URL: "https://www.myrepublic.co.id",
      })
    ).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);

    try {
      parseEnvPublik({
        NEXT_PUBLIC_SUPABASE_URL: nilaiRahasiaPalsu,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
        NEXT_PUBLIC_SITE_URL: "https://www.myrepublic.co.id",
      });
    } catch (error) {
      const pesan = error instanceof Error ? error.message : "";
      expect(pesan).toContain("NEXT_PUBLIC_SUPABASE_URL");
      expect(pesan).toContain("NEXT_PUBLIC_SUPABASE_ANON_KEY");
      expect(pesan).not.toContain(nilaiRahasiaPalsu);
    }
  });

  it("harus mengembalikan objek env server dan melewati stub server-only ketika seluruh variabel server valid", () => {
    const hasil = parseEnvServer({
      SUPABASE_SERVICE_ROLE_KEY: "service-role-palsu-untuk-uji",
      DATABASE_URL: "postgres://db.contoh.supabase.co:6543/postgres",
    });

    expect(hasil.SUPABASE_SERVICE_ROLE_KEY).toBe("service-role-palsu-untuk-uji");
    expect(hasil.DATABASE_URL).toBe("postgres://db.contoh.supabase.co:6543/postgres");
  });

  it("harus melempar error tanpa membocorkan rahasia ketika env server tidak valid", () => {
    const rahasiaPalsu = "rahasia-database-palsu";

    try {
      parseEnvServer({
        SUPABASE_SERVICE_ROLE_KEY: "",
        DATABASE_URL: rahasiaPalsu,
      });
      expect.unreachable("Seharusnya melempar error validasi env server");
    } catch (error) {
      const pesan = error instanceof Error ? error.message : "";
      expect(pesan).toContain("SUPABASE_SERVICE_ROLE_KEY");
      expect(pesan).toContain("DATABASE_URL");
      expect(pesan).not.toContain(rahasiaPalsu);
    }
  });

  it("harus memvalidasi env database skrip ketika DATABASE_URL_MIGRASI valid", () => {
    const hasil = parseEnvDatabaseSkrip({
      DATABASE_URL_MIGRASI: "postgres://aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres",
    });

    expect(hasil.DATABASE_URL_MIGRASI).toBe(
      "postgres://aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres"
    );
  });

  it("harus melempar error dengan nama kunci ketika env admin awal tidak lengkap", () => {
    const kataSandiPendek = "123";

    try {
      parseEnvAdminAwal({
        DATABASE_URL_MIGRASI: "https://valid.contoh.id",
        NEXT_PUBLIC_SUPABASE_URL: "https://contoh.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "service-key-palsu",
        ADMIN_AWAL_EMAIL: "bukan-email",
        ADMIN_AWAL_PASSWORD: kataSandiPendek,
      });
      expect.unreachable("Seharusnya melempar error validasi env admin awal");
    } catch (error) {
      const pesan = error instanceof Error ? error.message : "";
      expect(pesan).toContain("ADMIN_AWAL_EMAIL");
      expect(pesan).toContain("ADMIN_AWAL_PASSWORD");
      expect(pesan).not.toContain(kataSandiPendek);
    }
  });
});
