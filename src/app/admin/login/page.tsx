import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormLoginAdmin } from "@/components/admin/form-login-admin";
import { LogoMyRepublic } from "@/components/header-publik/logo-myrepublic";
import { validasiNextAdmin } from "@/lib/validasi/url-dan-formulir";
import styles from "./login-admin.module.css";

export const metadata: Metadata = {
  title: "Masuk Admin CMS | MyRepublic Indonesia",
  robots: {
    index: false,
    follow: false,
  },
};

type SearchParamsLogin = Promise<{
  next?: string;
}>;

async function KontenLoginAdmin({
  searchParams,
}: {
  searchParams: SearchParamsLogin;
}) {
  const params = await searchParams;
  const nextAman = validasiNextAdmin(params.next);
  return <FormLoginAdmin nextPath={nextAman} />;
}

export default function LoginAdminPage({
  searchParams,
}: {
  searchParams: SearchParamsLogin;
}) {
  return (
    <main className={styles["halaman-login"]}>
      <div className={styles["logo-atas"]}>
        <LogoMyRepublic />
        <span className={styles["label-portal"]}>Admin CMS</span>
      </div>

      <section aria-labelledby="judul-login-admin" className={styles["kartu-login"]}>
        <div className={styles["kepala-kartu"]}>
          <h1 id="judul-login-admin" className={styles["judul-login"]}>
            Masuk ke Panel Admin
          </h1>
          <p className={styles["deskripsi-login"]}>
            Gunakan akun administrator, editor, atau viewer yang terdaftar di
            MyRepublic Indonesia.
          </p>
        </div>

        <Suspense
          fallback={
            <div
              role="status"
              aria-live="polite"
              className={styles["skeleton-form"]}
            >
              Memuat formulir masuk...
            </div>
          }
        >
          <KontenLoginAdmin searchParams={searchParams} />
        </Suspense>
      </section>

      <Link href="/" className={styles["tautan-beranda"]}>
        Kembali ke Situs Publik MyRepublic
      </Link>
    </main>
  );
}
