"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { PesanErrorField } from "@/components/formulir/elemen-formulir";
import { masukAdmin } from "@/lib/admin/aksi-auth";
import {
  KODE_ERROR,
  buatResponsError,
  type ResponsError,
} from "@/lib/validasi/kode-error";
import styles from "./form-login-admin.module.css";

export interface PropsFormLoginAdmin {
  nextPath?: string;
}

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
    <form noValidate onSubmit={tanganiSubmit} className={styles["formulir"]}>
      <div className={styles["grup-field"]}>
        <label htmlFor="login-admin-email" className={styles["label-field"]}>
          Email Admin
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
          placeholder="admin@myrepublic.co.id"
          className={styles["input-teks"]}
        />
      </div>

      <div className={styles["grup-field"]}>
        <label htmlFor="login-admin-sandi" className={styles["label-field"]}>
          Kata Sandi
        </label>
        <div className={styles["wadah-sandi"]}>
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
            className={`${styles["input-teks"]} ${styles["input-sandi"]}`}
          />
          <button
            type="button"
            onClick={() => setTampilkanSandi((sebelum) => !sebelum)}
            aria-label={
              tampilkanSandi ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
            }
            aria-pressed={tampilkanSandi}
            className={styles["tombol-toggle-sandi"]}
          >
            {tampilkanSandi ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {errorForm ? (
        <PesanErrorField id="error-login-admin" error={errorForm} />
      ) : null}

      <button
        type="submit"
        disabled={sedangMemproses}
        className={styles["tombol-masuk"]}
      >
        <LogIn size={18} aria-hidden="true" />
        <span>{sedangMemproses ? "Memeriksa kredensial..." : "Masuk"}</span>
      </button>
    </form>
  );
}
