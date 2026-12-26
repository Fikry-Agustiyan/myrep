import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const { mockGetDb, mockSetSession, mockUpdateUser, mockSignOut, mockReplace, urutanDb, keadaanDb } =
  vi.hoisted(() => ({
    mockGetDb: vi.fn(),
    mockSetSession: vi.fn(),
    mockUpdateUser: vi.fn(),
    mockSignOut: vi.fn(),
    mockReplace: vi.fn(),
    urutanDb: [] as string[],
    keadaanDb: {
      jumlahEmail: 1,
      jumlahIp: 1,
      jumlahGlobal: 1,
      gagalBersih: false,
      gagalInsertEmail: false,
      gagalInsertEmailUmum: false,
      gagalKolom: false,
      kunciInsert: [] as string[],
    },
  }));

vi.mock("@/lib/drizzle", () => ({ getDb: mockGetDb }));

vi.mock("@/lib/supabase/klien-browser", () => ({
  buatKlienSupabaseBrowser: () => ({
    auth: {
      setSession: mockSetSession,
      updateUser: mockUpdateUser,
      signOut: mockSignOut,
    },
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

import { FormResetSandi } from "@/components/admin/form-reset-sandi";
import {
  bersihkanPercobaanLogin,
  lepasReservasiLogin,
  reservasiPercobaanLogin,
} from "@/lib/admin/keamanan";

function bacaBerkas(path: string): string {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

function siapkanDbPalsu(): void {
  mockGetDb.mockReturnValue({
    delete: () => ({
      where: async () => {
        urutanDb.push("delete");
      },
    }),
    execute: async () => {
      urutanDb.push("execute");
      if (keadaanDb.gagalBersih) {
        throw new Error("bersih gagal");
      }
    },
    insert: () => ({
      values: (nilai: { email: string }) => ({
        onConflictDoUpdate: () => ({
          returning: async () => {
            urutanDb.push(`insert:${nilai.email}`);
            if (
              keadaanDb.gagalKolom &&
              !nilai.email.startsWith("ip:") &&
              nilai.email !== "__global__"
            ) {
              throw Object.assign(
                new Error('column "x" of relation "percobaan_login" does not exist'),
                { code: "42703" }
              );
            }
            if (
              keadaanDb.gagalInsertEmailUmum &&
              !nilai.email.startsWith("ip:") &&
              nilai.email !== "__global__"
            ) {
              throw new Error("koneksi basis data terputus");
            }
            if (
              keadaanDb.gagalInsertEmail &&
              !nilai.email.startsWith("ip:") &&
              nilai.email !== "__global__"
            ) {
              throw Object.assign(new Error('relation "percobaan_login" does not exist'), {
                code: "42P01",
              });
            }
            keadaanDb.kunciInsert.push(nilai.email);
            const jumlah =
              nilai.email === "__global__"
                ? keadaanDb.jumlahGlobal
                : nilai.email.startsWith("ip:")
                  ? keadaanDb.jumlahIp
                  : keadaanDb.jumlahEmail;
            return [{ jumlah }];
          },
        }),
      }),
    }),
    update: () => ({
      set: () => ({
        where: async () => {
          urutanDb.push("update");
        },
      }),
    }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  urutanDb.length = 0;
  keadaanDb.jumlahEmail = 1;
  keadaanDb.jumlahIp = 1;
  keadaanDb.jumlahGlobal = 1;
  keadaanDb.gagalBersih = false;
  keadaanDb.gagalInsertEmail = false;
  keadaanDb.gagalInsertEmailUmum = false;
  keadaanDb.gagalKolom = false;
  keadaanDb.kunciInsert = [];
  siapkanDbPalsu();
  window.history.replaceState(null, "", "/admin/reset-sandi");
});

describe("reservasi percobaan login", () => {
  test("mengizinkan reservasi email kelima dan menolak keenam dalam jendela yang sama", async () => {
    keadaanDb.jumlahEmail = 5;
    await expect(reservasiPercobaanLogin("admin@contoh.id")).resolves.toBe(true);
    keadaanDb.jumlahEmail = 6;
    await expect(reservasiPercobaanLogin("admin@contoh.id")).resolves.toBe(false);
  });

  test("bucket IP membatasi alamat yang sama dan kunci IP tidak menyimpan alamat mentah", async () => {
    keadaanDb.jumlahGlobal = 2;
    keadaanDb.jumlahIp = 20;
    await expect(reservasiPercobaanLogin("admin@contoh.id", "203.0.113.7")).resolves.toBe(true);
    expect(keadaanDb.kunciInsert[0]).toMatch(/^ip:[0-9a-f]{64}$/);
    expect(keadaanDb.kunciInsert.join(" ")).not.toContain("203.0.113.7");
    urutanDb.length = 0;
    keadaanDb.jumlahIp = 21;
    await expect(reservasiPercobaanLogin("lain@contoh.id", "203.0.113.7")).resolves.toBe(false);
    expect(urutanDb).toHaveLength(1);
    expect(urutanDb[0]).toMatch(/^insert:ip:/);
  });

  test("cap global minimal 1000 dan penolakannya mengompensasi bucket IP dan email", async () => {
    keadaanDb.jumlahGlobal = 1000;
    await expect(reservasiPercobaanLogin("admin@contoh.id", "203.0.113.7")).resolves.toBe(true);
    urutanDb.length = 0;
    keadaanDb.jumlahGlobal = 1001;
    await expect(reservasiPercobaanLogin("admin@contoh.id", "203.0.113.7")).resolves.toBe(false);
    expect(urutanDb[0]).toMatch(/^insert:ip:/);
    expect(urutanDb.slice(1)).toEqual(["insert:admin@contoh.id", "insert:__global__", "update"]);
  });

  test("penolakan bucket email tidak menghitung bucket global dan mengompensasi bucket IP", async () => {
    keadaanDb.jumlahEmail = 6;
    await expect(reservasiPercobaanLogin("admin@contoh.id", "203.0.113.7")).resolves.toBe(false);
    expect(urutanDb).not.toContain("insert:__global__");
    expect(urutanDb[urutanDb.length - 1]).toBe("update");
  });

  test("tabel batas login belum termigrasi memakai cadangan memori terbatas, bukan error server", async () => {
    keadaanDb.gagalInsertEmail = true;
    for (let i = 0; i < 5; i += 1) {
      await expect(reservasiPercobaanLogin("cadangan@contoh.id", "203.0.113.9")).resolves.toBe(
        true
      );
    }
    await expect(reservasiPercobaanLogin("cadangan@contoh.id", "203.0.113.9")).resolves.toBe(false);
    expect(urutanDb).toContain("update");
    expect(urutanDb).not.toContain("insert:__global__");
  });

  test("galat umum mengompensasi reservasi IP sebelum melempar", async () => {
    keadaanDb.gagalInsertEmailUmum = true;
    await expect(reservasiPercobaanLogin("umum@contoh.id", "203.0.113.10")).rejects.toThrow(
      "koneksi basis data terputus"
    );
    expect(urutanDb[urutanDb.length - 1]).toBe("update");
    expect(urutanDb).not.toContain("insert:__global__");
  });

  test("galat kolom skema rusak dilempar, bukan cadangan memori", async () => {
    keadaanDb.gagalKolom = true;
    await expect(reservasiPercobaanLogin("kolom@contoh.id", "203.0.113.12")).rejects.toThrow(
      'column "x" of relation "percobaan_login" does not exist'
    );
    expect(urutanDb).not.toContain("insert:__global__");
  });

  test("sukses membersihkan cadangan memori email", async () => {
    keadaanDb.gagalInsertEmail = true;
    for (let i = 0; i < 5; i += 1) {
      await expect(reservasiPercobaanLogin("bersih@contoh.id", "203.0.113.11")).resolves.toBe(true);
    }
    await expect(reservasiPercobaanLogin("bersih@contoh.id", "203.0.113.11")).resolves.toBe(false);
    await bersihkanPercobaanLogin("bersih@contoh.id", "203.0.113.11");
    await expect(reservasiPercobaanLogin("bersih@contoh.id", "203.0.113.11")).resolves.toBe(true);
  });

  test("tanpa alamat IP hanya bucket global dan email yang dipakai", async () => {
    keadaanDb.jumlahGlobal = 2;
    await expect(reservasiPercobaanLogin("admin@contoh.id", null)).resolves.toBe(true);
    expect(urutanDb).toEqual(["insert:admin@contoh.id", "insert:__global__"]);
  });

  test("cleanup kedaluwarsa batched berkala, bukan tiap request, dan gagalnya tidak menolak login", async () => {
    keadaanDb.jumlahGlobal = 24;
    await reservasiPercobaanLogin("admin@contoh.id");
    expect(urutanDb).not.toContain("execute");
    urutanDb.length = 0;
    keadaanDb.jumlahGlobal = 1;
    await reservasiPercobaanLogin("admin@contoh.id");
    expect(urutanDb).toContain("execute");
    urutanDb.length = 0;
    keadaanDb.jumlahGlobal = 25;
    await reservasiPercobaanLogin("admin@contoh.id");
    expect(urutanDb).toEqual(["insert:admin@contoh.id", "insert:__global__", "execute"]);
    keadaanDb.jumlahGlobal = 50;
    keadaanDb.gagalBersih = true;
    await expect(reservasiPercobaanLogin("admin@contoh.id")).resolves.toBe(true);
    const keamanan = bacaBerkas("src/lib/admin/keamanan.ts");
    expect(keamanan).toContain("onConflictDoUpdate");
    expect(keamanan).toContain("interval '15 minutes'");
    expect(keamanan).toContain("limit ${BATAS_BERSIH}");
    expect(keamanan).toContain('order by "jendela_mulai"');
    expect(keamanan).toContain("reservasiCadanganMemori");
  });

  test("melepas dan membersihkan reservasi melalui basis data", async () => {
    await lepasReservasiLogin("admin@contoh.id", "203.0.113.7");
    await bersihkanPercobaanLogin("admin@contoh.id", "203.0.113.7");
    expect(urutanDb).toEqual(["update", "delete", "update"]);
  });

  test("mereservasi sebelum verifikasi kata sandi dan melepasnya saat kesalahan server", () => {
    const aksiAuth = bacaBerkas("src/lib/admin/aksi-auth.ts");
    expect(aksiAuth.indexOf("reservasiPercobaanLogin(kunciLogin, alamatIp)")).toBeLessThan(
      aksiAuth.indexOf("signInWithPassword")
    );
    expect(aksiAuth).toContain("lepasReservasiLogin(kunciLogin, alamatIp)");
    expect(aksiAuth.indexOf("bersihkanPercobaanLogin(kunciLogin, alamatIp)")).toBeLessThan(
      aksiAuth.indexOf("redirect(validasiNextAdmin")
    );
    expect(aksiAuth).toContain("hasilEmail.data.toLowerCase()");
    expect(aksiAuth).toContain('kepala.get("x-real-ip")');
    expect(aksiAuth).toContain('kepala.get("x-forwarded-for")');
    expect(aksiAuth).toContain("isIP(alamatIp)");
  });
});

describe("halaman reset sandi recovery", () => {
  test("membersihkan fragment, memasang sesi recovery, lalu memperbarui kata sandi", async () => {
    mockSetSession.mockResolvedValue({ error: null });
    mockUpdateUser.mockResolvedValue({ error: null });
    mockSignOut.mockResolvedValue({ error: null });
    window.history.replaceState(
      null,
      "",
      "/admin/reset-sandi#access_token=token-akses&refresh_token=token-segar&type=recovery"
    );

    render(<FormResetSandi />);

    await waitFor(() => expect(window.location.hash).toBe(""));
    expect(mockSetSession).toHaveBeenCalledWith({
      access_token: "token-akses",
      refresh_token: "token-segar",
    });
    fireEvent.change(await screen.findByLabelText("Kata Sandi Baru"), {
      target: { value: "sandi-baru-kuat" },
    });
    fireEvent.change(screen.getByLabelText("Konfirmasi Kata Sandi Baru"), {
      target: { value: "sandi-baru-kuat" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Kata Sandi Baru" }));

    await waitFor(() =>
      expect(mockUpdateUser).toHaveBeenCalledWith({ password: "sandi-baru-kuat" })
    );
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/admin/login"));
    expect(mockSignOut).toHaveBeenCalled();
  });

  test("menolak fragment bukan recovery tanpa memasang sesi", async () => {
    window.history.replaceState(null, "", "/admin/reset-sandi#access_token=x&type=signup");
    render(<FormResetSandi />);
    expect((await screen.findByRole("alert")).textContent).toContain("tidak valid");
    expect(window.location.hash).toBe("");
    expect(mockSetSession).not.toHaveBeenCalled();
  });

  test("tautan reset mengarah ke halaman reset dan proxy tidak mengalihkannya ke login", () => {
    expect(bacaBerkas("src/lib/admin/aksi-pengguna.ts")).toContain(
      "redirectTo: `${origin}/admin/reset-sandi`"
    );
    const proxy = bacaBerkas("src/proxy.ts");
    expect(proxy.indexOf('path === "/admin/reset-sandi"')).toBeLessThan(
      proxy.indexOf("} else if (!user) {")
    );
  });
});

describe("migrasi grant kolom publik", () => {
  const migrasi = bacaBerkas("db/migrations/0002_keamanan-login-publik.sql");

  test("mencabut akses anon dan authenticated lalu memberi kolom publik eksplisit ke anon", () => {
    expect(migrasi).toContain('CREATE TABLE "percobaan_login"');
    expect(migrasi).toContain('ALTER TABLE "percobaan_login" ENABLE ROW LEVEL SECURITY');
    expect(migrasi).toContain('FROM PUBLIC, "anon", "authenticated"');
    expect(migrasi).toContain('"admin_user", "percobaan_login"');
    expect(migrasi.match(/GRANT SELECT/g)).toHaveLength(10);
    expect(migrasi).not.toMatch(/GRANT[^;]*TO "authenticated"/);
  });

  test("tidak memberi kolom internal ke anon", () => {
    const daftarGrant = migrasi
      .split("\n")
      .filter((baris) => baris.startsWith("GRANT SELECT"))
      .join("\n");
    expect(daftarGrant).not.toContain('"sumber"');
    expect(daftarGrant).not.toContain('"catatan"');
    expect(daftarGrant).not.toContain('"diubah_oleh"');
    expect(daftarGrant).not.toContain('"created_at"');
    expect(daftarGrant).not.toContain('"updated_at"');
    expect(daftarGrant).toContain('"catatan_publik"');
    expect(daftarGrant).toContain('"sudah_terbit"');
  });

  test("default privileges mencabut akses objek masa depan dari peran publik", () => {
    const berkas = readdirSync(resolve(process.cwd(), "db/migrations")).find((nama) =>
      nama.startsWith("0003_")
    );
    expect(berkas).toBeTruthy();
    const migrasiDefault = bacaBerkas(`db/migrations/${berkas}`);
    for (const objek of ["TABLES", "SEQUENCES", "FUNCTIONS", "TYPES"]) {
      expect(migrasiDefault).toContain(
        `ALTER DEFAULT PRIVILEGES IN SCHEMA "public" REVOKE ALL ON ${objek} FROM PUBLIC, "anon", "authenticated"`
      );
    }
    expect(migrasiDefault).not.toContain("GRANT");
    const jurnal = bacaBerkas("db/migrations/meta/_journal.json");
    expect(jurnal).toContain(berkas?.replace(".sql", ""));
  });
});
