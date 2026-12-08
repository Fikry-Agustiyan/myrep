import Link from "next/link";
import { AlertCircle, CheckCircle2, MessageCircle } from "lucide-react";
import type { ResponsError } from "@/lib/validasi/kode-error";
import styles from "./elemen-formulir.module.css";

export interface PropsPesanErrorField {
  id: string;
  error?: ResponsError | null;
}

export function PesanErrorField({ id, error }: PropsPesanErrorField) {
  if (!error) {
    return null;
  }

  return (
    <p id={id} role="alert" className={styles["pesan-error"]}>
      <AlertCircle
        size={16}
        aria-hidden="true"
        className={styles["ikon-error"]}
      />
      <span className={styles["isi-error"]}>
        <code className={styles["kode-error"]}>{error.kode}</code>{" "}
        <span>{error.detail ? `${error.pesan}: ${error.detail}` : error.pesan}</span>
      </span>
    </p>
  );
}

export interface PropsHeaderHalamanPublik {
  labelBreadcrumb: string;
  judul: string;
  deskripsi: string;
  varian?: "gelap" | "terang";
}

export function HeaderHalamanPublik({
  labelBreadcrumb,
  judul,
  deskripsi,
  varian = "gelap",
}: PropsHeaderHalamanPublik) {
  return (
    <header
      className={`${styles["header-halaman"]} ${
        varian === "terang" ? styles["header-terang"] : styles["header-gelap"]
      }`}
    >
      <div className={styles["wadah-header"]}>
        <nav aria-label="Breadcrumb">
          <ol className={styles["breadcrumb-daftar"]}>
            <li>
              <Link href="/" className={styles["tautan-breadcrumb"]}>
                Beranda
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">{labelBreadcrumb}</li>
          </ol>
        </nav>
        <h1 className={styles["judul-halaman"]}>{judul}</h1>
        <p className={styles["deskripsi-halaman"]}>{deskripsi}</p>
      </div>
    </header>
  );
}

export interface PropsKartuKonfirmasiWa {
  judul: string;
  pesan: string;
  tautanWa: string;
  labelTombolWa: string;
  labelTombolUlang?: string;
  onUlang?: () => void;
}

export function KartuKonfirmasiWa({
  judul,
  pesan,
  tautanWa,
  labelTombolWa,
  labelTombolUlang,
  onUlang,
}: PropsKartuKonfirmasiWa) {
  return (
    <section
      role="status"
      aria-live="polite"
      className={styles["kartu-konfirmasi"]}
    >
      <div className={styles["kepala-konfirmasi"]}>
        <CheckCircle2
          size={24}
          aria-hidden="true"
          className={styles["ikon-sukses"]}
        />
        <h2 className={styles["judul-konfirmasi"]}>{judul}</h2>
      </div>
      <p className={styles["teks-konfirmasi"]}>{pesan}</p>
      <div className={styles["aksi-konfirmasi"]}>
        <a
          href={tautanWa}
          target="_blank"
          rel="noopener noreferrer"
          className={styles["tombol-wa"]}
        >
          <MessageCircle size={18} aria-hidden="true" />
          <span>{labelTombolWa}</span>
        </a>
        {labelTombolUlang && onUlang ? (
          <button
            type="button"
            onClick={onUlang}
            className={styles["tombol-ulang"]}
          >
            {labelTombolUlang}
          </button>
        ) : null}
      </div>
    </section>
  );
}
