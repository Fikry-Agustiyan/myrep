import Link from "next/link";
import { AlertCircle } from "lucide-react";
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
      <AlertCircle size={16} aria-hidden="true" className={styles["ikon-error"]} />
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
