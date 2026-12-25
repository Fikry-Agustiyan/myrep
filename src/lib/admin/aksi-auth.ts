"use server";

import { isIP } from "node:net";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminUser } from "@/db/schema";
import { getDb } from "@/lib/drizzle";
import { buatKlienSupabaseServer } from "@/lib/supabase/klien-server";
import { KODE_ERROR, buatResponsError, type ResponsError } from "@/lib/validasi/kode-error";
import { validasiNextAdmin } from "@/lib/validasi/url-dan-formulir";
import {
  bersihkanPercobaanLogin,
  catatAuditAdmin,
  lepasReservasiLogin,
  reservasiPercobaanLogin,
} from "@/lib/admin/keamanan";

export interface MasukanMasukAdmin {
  email: string;
  kataSandi: string;
  next?: string | null;
}

export type HasilMasukAdmin = {
  sukses: false;
  error: ResponsError;
};

const skemaEmailLogin = z.string().trim().min(1).max(254).pipe(z.email());
const skemaKataSandiLogin = z.string().min(1).max(200);

async function ambilAlamatIp(): Promise<string | null> {
  try {
    const kepala = await headers();
    const kandidat = [kepala.get("x-real-ip"), kepala.get("x-forwarded-for")?.split(",")[0]];
    for (const nilai of kandidat) {
      const alamatIp = nilai?.trim();
      if (alamatIp && isIP(alamatIp)) {
        return alamatIp;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function masukAdmin(masukan: FormData | MasukanMasukAdmin): Promise<HasilMasukAdmin> {
  const mentah =
    masukan instanceof FormData
      ? {
          email: String(masukan.get("email") ?? ""),
          kataSandi: String(masukan.get("kataSandi") ?? ""),
          next: masukan.get("next") ? String(masukan.get("next")) : undefined,
        }
      : masukan;

  const hasilEmail = skemaEmailLogin.safeParse(mentah.email);
  if (!hasilEmail.success) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.EMAIL_TIDAK_VALID),
    };
  }

  const hasilKataSandi = skemaKataSandiLogin.safeParse(mentah.kataSandi);
  if (!hasilKataSandi.success) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.EMAIL_ATAU_KATA_SANDI_SALAH),
    };
  }

  const kunciLogin = hasilEmail.data.toLowerCase();
  const alamatIp = await ambilAlamatIp();
  let tereservasi = false;
  try {
    if (!(await reservasiPercobaanLogin(kunciLogin, alamatIp))) {
      catatAuditAdmin("login_dibatasi", kunciLogin);
      return { sukses: false, error: buatResponsError(KODE_ERROR.EMAIL_ATAU_KATA_SANDI_SALAH) };
    }
    tereservasi = true;
    const supabase = await buatKlienSupabaseServer();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: hasilEmail.data,
      password: hasilKataSandi.data,
    });

    if (error || !data.user) {
      catatAuditAdmin("login_gagal", kunciLogin);
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.EMAIL_ATAU_KATA_SANDI_SALAH),
      };
    }

    const [barisAdmin] = await getDb()
      .select({ id: adminUser.id })
      .from(adminUser)
      .where(eq(adminUser.id, data.user.id))
      .limit(1);

    if (!barisAdmin) {
      catatAuditAdmin("login_non_admin_ditolak", kunciLogin);
      await supabase.auth.signOut();
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.EMAIL_ATAU_KATA_SANDI_SALAH),
      };
    }
  } catch {
    if (tereservasi) {
      await lepasReservasiLogin(kunciLogin, alamatIp).catch(() => undefined);
    }
    console.error(
      JSON.stringify({
        waktu: new Date().toISOString(),
        kode: KODE_ERROR.KESALAHAN_SERVER,
        konteks: "masukAdmin",
      })
    );
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
    };
  }

  await bersihkanPercobaanLogin(kunciLogin, alamatIp).catch(() => undefined);
  catatAuditAdmin("login_berhasil", kunciLogin);
  redirect(validasiNextAdmin(mentah.next));
}

export async function keluarAdmin(): Promise<void> {
  const supabase = await buatKlienSupabaseServer();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
