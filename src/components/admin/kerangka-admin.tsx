import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import {
  ambilSesiAdminSaatIni,
  type PeranAdmin,
} from "@/lib/admin/rbac";
import { KODE_ERROR, PESAN_ERROR } from "@/lib/validasi/kode-error";
import {
  ShellAdminNav,
  type ItemMenuAdmin,
} from "./shell-admin-nav";
import styles from "./shell-admin.module.css";

const MENU_ADMIN_DASAR: readonly ItemMenuAdmin[] = [
  { href: "/admin", label: "Dashboard", ikon: "dashboard" },
  { href: "/admin/paket", label: "Paket Internet", ikon: "paket" },
  { href: "/admin/promo", label: "Promo", ikon: "promo" },
  { href: "/admin/channel", label: "Channel & OTT", ikon: "channel" },
  { href: "/admin/area", label: "Area Jangkauan", ikon: "area" },
  { href: "/admin/faq", label: "FAQ", ikon: "faq" },
  { href: "/admin/cabang", label: "Cabang", ikon: "cabang" },
  { href: "/admin/artikel", label: "Artikel", ikon: "artikel" },
  { href: "/admin/testimoni", label: "Testimoni", ikon: "testimoni" },
  { href: "/admin/addon", label: "Add-on", ikon: "addon" },
  { href: "/admin/kontak-sales", label: "Kontak WhatsApp Sales", ikon: "kontak-sales" },
];

const MENU_KHUSUS_ADMIN: ItemMenuAdmin = {
  href: "/admin/pengguna",
  label: "Pengguna & Peran",
  ikon: "pengguna",
};

export interface PropsKerangkaAdmin {
  judulHalaman: string;
  deskripsiHalaman?: string;
  peranDiizinkan?: readonly PeranAdmin[];
  children: ReactNode;
}

export async function KerangkaAdmin({
  judulHalaman,
  deskripsiHalaman,
  peranDiizinkan,
  children,
}: PropsKerangkaAdmin) {
  const sesi = await ambilSesiAdminSaatIni();

  if (!sesi) {
    redirect("/admin/login");
  }

  const daftarMenu: ItemMenuAdmin[] =
    sesi.peran === "admin"
      ? [...MENU_ADMIN_DASAR, MENU_KHUSUS_ADMIN]
      : [...MENU_ADMIN_DASAR];

  const bolehAkses =
    !peranDiizinkan || peranDiizinkan.includes(sesi.peran);

  return (
    <ShellAdminNav
      sesi={sesi}
      daftarMenu={daftarMenu}
      judulHalaman={judulHalaman}
      deskripsiHalaman={deskripsiHalaman}
    >
      {bolehAkses ? (
        children
      ) : (
        <section
          aria-label="Akses ditolak"
          className={styles["kartu-akses-ditolak"]}
        >
          <span className={styles["kode-ditolak"]}>
            {KODE_ERROR.AKSES_DITOLAK}
          </span>
          <div className={styles["kepala-ditolak"]}>
            <ShieldAlert size={22} aria-hidden="true" />
            <h2 className={styles["judul-ditolak"]}>Akses Ditolak</h2>
          </div>
          <p className={styles["pesan-ditolak"]}>{PESAN_ERROR.AKSES_DITOLAK}</p>
          <Link href="/admin" className={styles["tautan-kembali-dashboard"]}>
            Kembali ke Dashboard
          </Link>
        </section>
      )}
    </ShellAdminNav>
  );
}
