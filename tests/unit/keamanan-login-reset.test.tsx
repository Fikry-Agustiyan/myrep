import { readFileSync } from "node:fs";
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
    keadaanDb: { jumlahBerikutnya: 1 },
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
    insert: () => ({
      values: () => ({
        onConflictDoUpdate: () => ({
          returning: async () => {
            urutanDb.push("insert");
            return [{ jumlah: keadaanDb.jumlahBerikutnya }];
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
  keadaanDb.jumlahBerikutnya = 1;
  siapkanDbPalsu();
  window.history.replaceState(null, "", "/admin/reset-sandi");
});

describe("reservasi percobaan login", () => {
  test("mengizinkan reservasi kelima dan menolak keenam dalam jendela yang sama", async () => {
    keadaanDb.jumlahBerikutnya = 5;
    await expect(reservasiPercobaanLogin("admin@contoh.id")).resolves.toBe(true);
    keadaanDb.jumlahBerikutnya = 6;
    await expect(reservasiPercobaanLogin("admin@contoh.id")).resolves.toBe(false);
  });

  test("membersihkan baris kedaluwarsa sebelum reservasi atomik", async () => {
    await reservasiPercobaanLogin("admin@contoh.id");
    expect(urutanDb).toEqual(["delete", "insert"]);
    const keamanan = bacaBerkas("src/lib/admin/keamanan.ts");
    expect(keamanan).toContain("onConflictDoUpdate");
    expect(keamanan).toContain("interval '15 minutes'");
    expect(keamanan).not.toContain("new Map");
  });

  test("melepas dan membersihkan reservasi melalui basis data", async () => {
    await lepasReservasiLogin("admin@contoh.id");
    await bersihkanPercobaanLogin("admin@contoh.id");
    expect(urutanDb).toEqual(["update", "delete"]);
  });

  test("mereservasi sebelum verifikasi kata sandi dan melepasnya saat kesalahan server", () => {
    const aksiAuth = bacaBerkas("src/lib/admin/aksi-auth.ts");
    expect(aksiAuth.indexOf("reservasiPercobaanLogin(kunciLogin)")).toBeLessThan(
      aksiAuth.indexOf("signInWithPassword")
    );
    expect(aksiAuth).toContain("lepasReservasiLogin(kunciLogin)");
    expect(aksiAuth.indexOf("bersihkanPercobaanLogin(kunciLogin)")).toBeLessThan(
      aksiAuth.indexOf("redirect(validasiNextAdmin")
    );
    expect(aksiAuth).toContain("hasilEmail.data.toLowerCase()");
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
});
