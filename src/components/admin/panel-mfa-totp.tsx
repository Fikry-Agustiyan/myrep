"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, KeyRound, RefreshCw, ShieldCheck } from "lucide-react";
import { PesanErrorField } from "@/components/formulir/elemen-formulir";
import { buatKlienSupabaseBrowser } from "@/lib/supabase/klien-browser";
import {
  KODE_ERROR,
  buatResponsError,
  type ResponsError,
} from "@/lib/validasi/kode-error";
import styles from "./panel-mfa-totp.module.css";

export interface PropsPanelMfaTotp {
  judul?: string;
  deskripsi?: string;
  onTerverifikasi?: () => void;
}

type StatusPanelMfa =
  | "memuat"
  | "perlu_enroll"
  | "siap_verifikasi"
  | "terverifikasi";

interface DataEnrollTotp {
  factorId: string;
  qrSrc: string;
  secret: string;
}

function ubahQrKeDataUrl(qrCode: string): string {
  if (qrCode.startsWith("data:")) {
    return qrCode;
  }
  return `data:image/svg+xml;utf-8,${encodeURIComponent(qrCode)}`;
}

export function PanelMfaTotp({
  judul = "Verifikasi Autentikasi Dua Faktor (2FA TOTP)",
  deskripsi = "Sesi admin Anda masih berada di level AAL1. Selesaikan verifikasi kode TOTP (AAL2) sebelum menyimpan perubahan sensitif.",
  onTerverifikasi,
}: PropsPanelMfaTotp) {
  const router = useRouter();
  const [status, setStatus] = useState<StatusPanelMfa>("memuat");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [enrollData, setEnrollData] = useState<DataEnrollTotp | null>(null);
  const [kodeOtp, setKodeOtp] = useState("");
  const [sedangMemproses, setSedangMemproses] = useState(false);
  const [errorMfa, setErrorMfa] = useState<ResponsError | null>(null);

  useEffect(() => {
    let aktif = true;
    const supabase = buatKlienSupabaseBrowser();

    async function periksaFaktorAwal() {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (!aktif) {
        return;
      }

      if (error) {
        setErrorMfa(
          buatResponsError(
            KODE_ERROR.KESALAHAN_SERVER,
            "Gagal memuat status faktor 2FA Anda"
          )
        );
        setStatus("perlu_enroll");
        return;
      }

      const totpTerverifikasi = data.totp[0];
      if (totpTerverifikasi) {
        setFactorId(totpTerverifikasi.id);
        setEnrollData(null);
        setStatus("siap_verifikasi");
        return;
      }

      setFactorId(null);
      setStatus("perlu_enroll");
    }

    void periksaFaktorAwal();

    return () => {
      aktif = false;
    };
  }, []);

  async function tanganiMuatStatus() {
    setErrorMfa(null);
    setSedangMemproses(true);

    try {
      const supabase = buatKlienSupabaseBrowser();
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) {
        setErrorMfa(
          buatResponsError(
            KODE_ERROR.KESALAHAN_SERVER,
            "Gagal memeriksa faktor 2FA dari Supabase Auth"
          )
        );
        return;
      }

      const totpTerverifikasi = data.totp[0];
      if (totpTerverifikasi) {
        setFactorId(totpTerverifikasi.id);
        setEnrollData(null);
        setStatus("siap_verifikasi");
        return;
      }

      setFactorId(null);
      setEnrollData(null);
      setStatus("perlu_enroll");
    } catch {
      setErrorMfa(buatResponsError(KODE_ERROR.KESALAHAN_SERVER));
    } finally {
      setSedangMemproses(false);
    }
  }

  async function tanganiEnrollTotp() {
    setErrorMfa(null);
    setSedangMemproses(true);

    try {
      const supabase = buatKlienSupabaseBrowser();
      let hasilEnroll = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "MyRepublic Admin TOTP",
      });

      if (hasilEnroll.error) {
        const { data: daftarFaktor } = await supabase.auth.mfa.listFactors();
        const sudahTerverifikasi = daftarFaktor?.totp[0];
        if (sudahTerverifikasi) {
          setFactorId(sudahTerverifikasi.id);
          setEnrollData(null);
          setStatus("siap_verifikasi");
          return;
        }

        const faktorBelumVerifikasi = (daftarFaktor?.all ?? []).filter(
          (faktor) =>
            faktor.factor_type === "totp" && faktor.status === "unverified"
        );

        if (faktorBelumVerifikasi.length > 0) {
          for (const faktor of faktorBelumVerifikasi) {
            await supabase.auth.mfa.unenroll({ factorId: faktor.id });
          }

          hasilEnroll = await supabase.auth.mfa.enroll({
            factorType: "totp",
            friendlyName: "MyRepublic Admin TOTP",
          });
        }
      }

      if (hasilEnroll.error || !hasilEnroll.data) {
        setErrorMfa(
          buatResponsError(
            KODE_ERROR.KESALAHAN_SERVER,
            "Gagal mengaktifkan autentikator TOTP baru"
          )
        );
        return;
      }

      setEnrollData({
        factorId: hasilEnroll.data.id,
        qrSrc: ubahQrKeDataUrl(hasilEnroll.data.totp.qr_code),
        secret: hasilEnroll.data.totp.secret,
      });
      setFactorId(hasilEnroll.data.id);
      setKodeOtp("");
      setStatus("siap_verifikasi");
    } catch {
      setErrorMfa(buatResponsError(KODE_ERROR.KESALAHAN_SERVER));
    } finally {
      setSedangMemproses(false);
    }
  }

  async function tanganiVerifikasiOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMfa(null);

    const targetFactorId = enrollData?.factorId ?? factorId;
    if (!targetFactorId) {
      setErrorMfa(
        buatResponsError(
          KODE_ERROR.MFA_DIPERLUKAN,
          "Faktor TOTP belum tersedia, silakan muat ulang status 2FA"
        )
      );
      return;
    }

    const kodeBersih = kodeOtp.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(kodeBersih)) {
      setErrorMfa(
        buatResponsError(
          KODE_ERROR.DATA_TIDAK_VALID,
          "Masukkan 6 digit kode OTP dari aplikasi autentikator"
        )
      );
      return;
    }

    setSedangMemproses(true);

    try {
      const supabase = buatKlienSupabaseBrowser();
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: targetFactorId,
        code: kodeBersih,
      });

      if (error) {
        setErrorMfa(
          buatResponsError(
            KODE_ERROR.MFA_DIPERLUKAN,
            "Kode OTP tidak cocok atau sudah kedaluwarsa"
          )
        );
        return;
      }

      setKodeOtp("");
      setEnrollData(null);
      setStatus("terverifikasi");
      onTerverifikasi?.();
      router.refresh();
    } catch {
      setErrorMfa(buatResponsError(KODE_ERROR.KESALAHAN_SERVER));
    } finally {
      setSedangMemproses(false);
    }
  }

  if (status === "terverifikasi") {
    return (
      <section role="status" aria-live="polite" className={styles["kartu-mfa-sukses"]}>
        <CheckCircle2 size={20} aria-hidden="true" />
        <span>
          Verifikasi 2FA berhasil (AAL2 aktif). Memuat ulang izin sesi admin...
        </span>
      </section>
    );
  }

  return (
    <section aria-labelledby="judul-panel-mfa" className={styles["kartu-mfa"]}>
      <div className={styles["kepala-mfa"]}>
        <div className={styles["grup-judul-mfa"]}>
          <ShieldCheck
            size={22}
            aria-hidden="true"
            className={styles["ikon-judul"]}
          />
          <div>
            <h2 id="judul-panel-mfa" className={styles["judul-mfa"]}>
              {judul}
            </h2>
            <p className={styles["deskripsi-mfa"]}>{deskripsi}</p>
          </div>
        </div>
        <span className={styles["lencana-aal"]}>Wajib AAL2</span>
      </div>

      <div className={styles["panel-isi-mfa"]}>
        {status === "memuat" ? (
          <p role="status" aria-live="polite" className={styles["teks-status"]}>
            Memeriksa status faktor TOTP akun Anda...
          </p>
        ) : null}

        {status === "perlu_enroll" ? (
          <>
            <p className={styles["teks-status"]}>
              Akun admin Anda belum memiliki faktor autentikator TOTP yang
              terverifikasi. Daftarkan aplikasi autentikator terlebih dahulu
              untuk meningkatkan sesi ke AAL2.
            </p>
            <div className={styles["baris-aksi"]}>
              <button
                type="button"
                disabled={sedangMemproses}
                onClick={tanganiEnrollTotp}
                className={styles["tombol-utama"]}
              >
                <KeyRound size={16} aria-hidden="true" />
                <span>
                  {sedangMemproses
                    ? "Menyiapkan TOTP..."
                    : "Aktifkan Autentikator TOTP"}
                </span>
              </button>

              <button
                type="button"
                disabled={sedangMemproses}
                onClick={tanganiMuatStatus}
                className={styles["tombol-sekunder"]}
              >
                <RefreshCw size={16} aria-hidden="true" />
                <span>Muat Status MFA</span>
              </button>
            </div>
          </>
        ) : null}

        {status === "siap_verifikasi" ? (
          <>
            {enrollData ? (
              <div className={styles["blok-enroll"]}>
                <div className={styles["wadah-qr"]}>
                  <Image
                    src={enrollData.qrSrc}
                    width={180}
                    height={180}
                    unoptimized
                    alt="Kode QR autentikator TOTP"
                    className={styles["gambar-qr"]}
                  />
                </div>
                <div className={styles["info-rahasia"]}>
                  <p className={styles["teks-status"]}>
                    Pindai kode QR di samping menggunakan aplikasi autentikator
                    (Google Authenticator, 1Password, atau Authy), lalu masukkan
                    6 digit kode verifikasi.
                  </p>
                  <span className={styles["label-kecil"]}>
                    Kunci manual jika tidak dapat memindai QR:
                  </span>
                  <code className={styles["kode-rahasia"]}>
                    {enrollData.secret}
                  </code>
                </div>
              </div>
            ) : (
              <p className={styles["teks-status"]}>
                Faktor TOTP sudah terdaftar pada akun ini. Masukkan 6 digit kode
                dari aplikasi autentikator Anda untuk mengaktifkan sesi AAL2.
              </p>
            )}

            <form
              noValidate
              onSubmit={tanganiVerifikasiOtp}
              className={styles["formulir-otp"]}
            >
              <div className={styles["baris-input-otp"]}>
                <div className={styles["grup-kode"]}>
                  <label htmlFor="mfa-totp-kode" className={styles["label-otp"]}>
                    Kode OTP 6 Digit
                  </label>
                  <input
                    id="mfa-totp-kode"
                    name="kodeOtp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={kodeOtp}
                    disabled={sedangMemproses}
                    onChange={(event) => {
                      setKodeOtp(event.target.value.replace(/[^\d]/g, "").slice(0, 6));
                      if (errorMfa) {
                        setErrorMfa(null);
                      }
                    }}
                    aria-invalid={Boolean(errorMfa)}
                    aria-describedby={errorMfa ? "mfa-totp-error" : undefined}
                    placeholder="123456"
                    className={styles["input-otp"]}
                  />
                </div>

                <div className={styles["baris-aksi"]}>
                  <button
                    type="submit"
                    disabled={sedangMemproses}
                    className={styles["tombol-utama"]}
                  >
                    <ShieldCheck size={16} aria-hidden="true" />
                    <span>
                      {sedangMemproses
                        ? "Memverifikasi..."
                        : "Verifikasi Kode 2FA"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={sedangMemproses}
                    onClick={tanganiMuatStatus}
                    className={styles["tombol-sekunder"]}
                  >
                    <RefreshCw size={16} aria-hidden="true" />
                    <span>Muat Ulang Status</span>
                  </button>
                </div>
              </div>
            </form>
          </>
        ) : null}

        {errorMfa ? (
          <PesanErrorField id="mfa-totp-error" error={errorMfa} />
        ) : null}
      </div>
    </section>
  );
}
