"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { pindahFokusKeTombolSubmit } from "@/components/admin/fokus-form-admin";
import { Button } from "@/components/ui/button";
import { buatKlienSupabaseBrowser } from "@/lib/supabase/klien-browser";

const KELAS_INPUT =
  "box-border min-h-11 w-full rounded-md border border-input bg-background px-3.5 py-2.5 text-base leading-snug text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none aria-invalid:border-destructive";

type KeadaanReset = "memuat" | "siap" | "tautan-tidak-valid";

export function FormResetSandi() {
  const router = useRouter();
  const [keadaan, setKeadaan] = useState<KeadaanReset>("memuat");
  const [kataSandiBaru, setKataSandiBaru] = useState("");
  const [konfirmasiSandi, setKonfirmasiSandi] = useState("");
  const [pesanError, setPesanError] = useState<string | null>(null);
  const [sedangMemproses, setSedangMemproses] = useState(false);
  const sudahDiprosesRef = useRef(false);

  useEffect(() => {
    if (sudahDiprosesRef.current) {
      return;
    }
    sudahDiprosesRef.current = true;
    const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    window.history.replaceState(null, "", window.location.pathname + window.location.search);

    const accessToken = fragment.get("access_token");
    const refreshToken = fragment.get("refresh_token");
    let dibatalkan = false;
    void (async () => {
      if (fragment.get("type") !== "recovery" || !accessToken || !refreshToken) {
        if (!dibatalkan) {
          setKeadaan("tautan-tidak-valid");
        }
        return;
      }
      try {
        const { error } = await buatKlienSupabaseBrowser().auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (!dibatalkan) {
          setKeadaan(error ? "tautan-tidak-valid" : "siap");
        }
      } catch {
        if (!dibatalkan) {
          setKeadaan("tautan-tidak-valid");
        }
      }
    })();
    return () => {
      dibatalkan = true;
    };
  }, []);

  async function tanganiSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sedangMemproses) {
      return;
    }
    pindahFokusKeTombolSubmit(event);
    setPesanError(null);
    if (kataSandiBaru.length < 8) {
      setPesanError("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (kataSandiBaru !== konfirmasiSandi) {
      setPesanError("Konfirmasi kata sandi tidak sama.");
      return;
    }
    setSedangMemproses(true);
    try {
      const supabase = buatKlienSupabaseBrowser();
      const { error } = await supabase.auth.updateUser({ password: kataSandiBaru });
      if (error) {
        setPesanError("Kata sandi gagal diperbarui. Minta tautan reset baru lalu coba lagi.");
        setSedangMemproses(false);
        return;
      }
      await supabase.auth.signOut();
      router.replace("/admin/login");
    } catch {
      setPesanError("Kata sandi gagal diperbarui. Minta tautan reset baru lalu coba lagi.");
      setSedangMemproses(false);
    }
  }

  if (keadaan === "memuat") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-lg bg-muted px-6 py-6 text-center text-sm text-muted-foreground"
      >
        Memeriksa tautan reset...
      </div>
    );
  }

  if (keadaan === "tautan-tidak-valid") {
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="text-sm leading-relaxed text-foreground">
          Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru kepada administrator.
        </p>
        <Button asChild variant="outline">
          <Link href="/admin/login">Kembali ke Halaman Masuk</Link>
        </Button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={tanganiSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="reset-sandi-baru" className="text-sm font-semibold">
          Kata Sandi Baru
        </label>
        <input
          id="reset-sandi-baru"
          name="kataSandiBaru"
          type="password"
          autoComplete="new-password"
          value={kataSandiBaru}
          disabled={sedangMemproses}
          onChange={(event) => setKataSandiBaru(event.target.value)}
          aria-invalid={Boolean(pesanError)}
          aria-describedby={pesanError ? "error-reset-sandi" : undefined}
          placeholder="Minimal 8 karakter"
          className={KELAS_INPUT}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="reset-sandi-konfirmasi" className="text-sm font-semibold">
          Konfirmasi Kata Sandi Baru
        </label>
        <input
          id="reset-sandi-konfirmasi"
          name="konfirmasiSandi"
          type="password"
          autoComplete="new-password"
          value={konfirmasiSandi}
          disabled={sedangMemproses}
          onChange={(event) => setKonfirmasiSandi(event.target.value)}
          aria-invalid={Boolean(pesanError)}
          aria-describedby={pesanError ? "error-reset-sandi" : undefined}
          placeholder="Ulangi kata sandi baru"
          className={KELAS_INPUT}
        />
      </div>
      {pesanError ? (
        <p id="error-reset-sandi" role="alert" className="text-sm font-medium text-destructive">
          {pesanError}
        </p>
      ) : null}
      <Button
        type="submit"
        aria-disabled={sedangMemproses || undefined}
        className="min-h-11 w-full"
      >
        {sedangMemproses ? "Menyimpan..." : "Simpan Kata Sandi Baru"}
      </Button>
    </form>
  );
}
