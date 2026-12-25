"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { pindahFokusKeTombolSubmit } from "@/components/admin/fokus-form-admin";
import { PesanErrorField } from "@/components/formulir/elemen-formulir";
import { Button } from "@/components/ui/button";
import { masukAdmin } from "@/lib/admin/aksi-auth";
import { KODE_ERROR, buatResponsError, type ResponsError } from "@/lib/validasi/kode-error";
import { cn } from "@/lib/utils";

export interface PropsFormLoginAdmin {
  nextPath?: string;
}

const KELAS_INPUT =
  "box-border min-h-11 w-full rounded-md border border-input bg-background px-3.5 py-2.5 text-base leading-snug text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none aria-invalid:border-destructive";

function isErrorRedirectNext(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("digest" in error)) {
    return false;
  }
  const digest = (error as { digest?: unknown }).digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

export function FormLoginAdmin({ nextPath = "/admin" }: PropsFormLoginAdmin) {
  const [email, setEmail] = useState("");
  const [kataSandi, setKataSandi] = useState("");
  const [tampilkanSandi, setTampilkanSandi] = useState(false);
  const [sedangMemproses, setSedangMemproses] = useState(false);
  const [errorForm, setErrorForm] = useState<ResponsError | null>(null);

  async function tanganiSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sedangMemproses) {
      return;
    }
    pindahFokusKeTombolSubmit(event);
    setErrorForm(null);
    setSedangMemproses(true);

    try {
      const hasil = await masukAdmin({
        email,
        kataSandi,
        next: nextPath,
      });

      if (hasil && !hasil.sukses) {
        setErrorForm(hasil.error);
        setSedangMemproses(false);
      }
    } catch (error) {
      if (isErrorRedirectNext(error)) {
        throw error;
      }
      setErrorForm(buatResponsError(KODE_ERROR.KESALAHAN_SERVER));
      setSedangMemproses(false);
    }
  }

  return (
    <form noValidate onSubmit={tanganiSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="login-admin-email" className="text-sm font-semibold">
          Email
        </label>
        <input
          id="login-admin-email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          disabled={sedangMemproses}
          onChange={(event) => {
            setEmail(event.target.value);
            if (errorForm) {
              setErrorForm(null);
            }
          }}
          aria-invalid={Boolean(errorForm)}
          aria-describedby={errorForm ? "error-login-admin" : undefined}
          placeholder="Masukkan email"
          className={KELAS_INPUT}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="login-admin-sandi" className="text-sm font-semibold">
          Kata Sandi
        </label>
        <div className="relative flex items-center">
          <input
            id="login-admin-sandi"
            name="kataSandi"
            type={tampilkanSandi ? "text" : "password"}
            autoComplete="current-password"
            value={kataSandi}
            disabled={sedangMemproses}
            onChange={(event) => {
              setKataSandi(event.target.value);
              if (errorForm) {
                setErrorForm(null);
              }
            }}
            aria-invalid={Boolean(errorForm)}
            aria-describedby={errorForm ? "error-login-admin" : undefined}
            placeholder="Masukkan kata sandi"
            className={cn(KELAS_INPUT, "pr-[50px]")}
          />
          <button
            type="button"
            onClick={() => setTampilkanSandi((sebelum) => !sebelum)}
            aria-label={tampilkanSandi ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            aria-pressed={tampilkanSandi}
            className="absolute right-1 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {tampilkanSandi ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {errorForm ? <PesanErrorField id="error-login-admin" error={errorForm} /> : null}

      <Button
        type="submit"
        size="lg"
        aria-disabled={sedangMemproses || undefined}
        className="w-full"
      >
        <LogIn aria-hidden="true" />
        <span>{sedangMemproses ? "Memeriksa kredensial..." : "Masuk"}</span>
      </Button>
    </form>
  );
}
