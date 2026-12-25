"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ExternalLink,
  HelpCircle,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Package,
  Phone,
  Puzzle,
  Tag,
  Tv,
  Users,
  X,
} from "lucide-react";
import { LogoMyRepublic } from "@/components/header-publik/logo-myrepublic";
import { useKunciDrawer } from "@/components/drawer/use-kunci-drawer";
import { keluarAdmin } from "@/lib/admin/aksi-auth";
import type { PeranAdmin, SesiAdmin } from "@/lib/admin/rbac";
import styles from "./shell-admin.module.css";

export type KunciIkonAdmin =
  | "dashboard"
  | "paket"
  | "promo"
  | "banner"
  | "channel"
  | "faq"
  | "testimoni"
  | "addon"
  | "kontak-sales"
  | "pengguna";

export interface ItemMenuAdmin {
  href: string;
  label: string;
  ikon: KunciIkonAdmin;
}

export interface PropsShellAdminNav {
  sesi: SesiAdmin;
  daftarMenu: readonly ItemMenuAdmin[];
  judulHalaman: string;
  deskripsiHalaman?: string;
  children: ReactNode;
}

const LABEL_PERAN: Record<PeranAdmin, string> = {
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

const KELAS_BADGE_PERAN: Record<PeranAdmin, string> = {
  admin: styles["peran-admin"],
  editor: styles["peran-editor"],
  viewer: styles["peran-viewer"],
};

function IkonMenuAdmin({ kunci }: { kunci: KunciIkonAdmin }) {
  switch (kunci) {
    case "dashboard":
      return <LayoutDashboard size={18} aria-hidden="true" />;
    case "paket":
      return <Package size={18} aria-hidden="true" />;
    case "promo":
      return <Tag size={18} aria-hidden="true" />;
    case "banner":
      return <Images size={18} aria-hidden="true" />;
    case "channel":
      return <Tv size={18} aria-hidden="true" />;
    case "faq":
      return <HelpCircle size={18} aria-hidden="true" />;
    case "testimoni":
      return <MessageSquareQuote size={18} aria-hidden="true" />;
    case "addon":
      return <Puzzle size={18} aria-hidden="true" />;
    case "kontak-sales":
      return <Phone size={18} aria-hidden="true" />;
    case "pengguna":
      return <Users size={18} aria-hidden="true" />;
  }
}

function isMenuAktif(pathname: string, href: string): boolean {
  if (href === "/admin") {
    return pathname === "/admin";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function IsiSidebarAdmin({
  sesi,
  daftarMenu,
  pathname,
  onKlikTautan,
}: {
  sesi: SesiAdmin;
  daftarMenu: readonly ItemMenuAdmin[];
  pathname: string;
  onKlikTautan?: () => void;
}) {
  return (
    <>
      <div className={styles["blok-sesi"]}>
        <span className={`${styles["badge-peran"]} ${KELAS_BADGE_PERAN[sesi.peran]}`}>
          {LABEL_PERAN[sesi.peran]}
        </span>
        <p className={styles["email-sesi"]}>{sesi.email}</p>
      </div>

      <ul className={styles["daftar-nav"]}>
        {daftarMenu.map((item) => {
          const aktif = isMenuAktif(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={aktif ? "page" : undefined}
                onClick={onKlikTautan}
                className={`${styles["tautan-nav"]} ${aktif ? styles["tautan-nav-aktif"] : ""}`}
              >
                <IkonMenuAdmin kunci={item.ikon} />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className={styles["kaki-sidebar"]}>
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className={styles["tautan-publik"]}
        >
          <ExternalLink size={16} aria-hidden="true" />
          <span>Lihat Situs Publik</span>
        </Link>

        <form action={keluarAdmin}>
          <button type="submit" className={styles["tombol-keluar"]}>
            <LogOut size={16} aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </form>
      </div>
    </>
  );
}

export function ShellAdminNav({
  sesi,
  daftarMenu,
  judulHalaman,
  deskripsiHalaman,
  children,
}: PropsShellAdminNav) {
  const pathname = usePathname();
  const [drawerTerbuka, setDrawerTerbuka] = useState(false);
  const tombolDrawerRef = useRef<HTMLButtonElement | null>(null);
  const sidebarRef = useRef<HTMLElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const drawerPernahTerbukaRef = useRef(false);

  useEffect(() => {
    function tanganiEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDrawerTerbuka(false);
      }
    }

    document.addEventListener("keydown", tanganiEscape);
    return () => {
      document.removeEventListener("keydown", tanganiEscape);
    };
  }, []);

  useEffect(() => {
    if (drawerTerbuka) {
      drawerPernahTerbukaRef.current = true;
      drawerRef.current?.querySelector<HTMLElement>("a[href]")?.focus();
    } else if (drawerPernahTerbukaRef.current) {
      tombolDrawerRef.current?.focus();
    }
  }, [drawerTerbuka]);

  useKunciDrawer(
    drawerTerbuka,
    drawerRef,
    tombolDrawerRef,
    "#konten-admin, a[href='#konten-admin'], header a[href='/admin'], aside"
  );

  useEffect(() => {
    if (!drawerTerbuka || typeof window.matchMedia !== "function") {
      return;
    }
    const kueriDesktop = window.matchMedia("(min-width: 1024px)");
    const tutupDiDesktop = () => {
      if (!kueriDesktop.matches) {
        return;
      }
      const fokusDiDrawer =
        drawerRef.current?.contains(document.activeElement) ||
        document.activeElement === tombolDrawerRef.current;
      drawerPernahTerbukaRef.current = false;
      setDrawerTerbuka(false);
      if (fokusDiDrawer) {
        sidebarRef.current?.querySelector<HTMLElement>("a[href]")?.focus({ preventScroll: true });
      }
    };
    tutupDiDesktop();
    kueriDesktop.addEventListener("change", tutupDiDesktop);
    return () => kueriDesktop.removeEventListener("change", tutupDiDesktop);
  }, [drawerTerbuka]);

  return (
    <div className={styles["wadah-admin"]}>
      <a href="#konten-admin" className={styles["lewati-konten"]}>
        Lewati ke konten utama
      </a>

      <header className={styles["topbar-mobile"]}>
        <div className={styles["topbar-kiri"]}>
          <button
            ref={tombolDrawerRef}
            type="button"
            className={styles["tombol-menu-mobile"]}
            aria-expanded={drawerTerbuka}
            aria-controls="drawer-admin-nav"
            aria-label={drawerTerbuka ? "Tutup menu admin" : "Buka menu admin"}
            onClick={() => setDrawerTerbuka((sebelum) => !sebelum)}
          >
            {drawerTerbuka ? (
              <X size={20} aria-hidden="true" />
            ) : (
              <Menu size={20} aria-hidden="true" />
            )}
          </button>

          <Link href="/admin" className={styles["tautan-logo"]}>
            <LogoMyRepublic />
          </Link>
        </div>

        <span className={`${styles["badge-peran"]} ${KELAS_BADGE_PERAN[sesi.peran]}`}>
          {LABEL_PERAN[sesi.peran]}
        </span>
      </header>

      <aside ref={sidebarRef} className={styles["sidebar-desktop"]} aria-label="Sidebar Admin CMS">
        <div className={styles["kepala-sidebar"]}>
          <Link href="/admin" className={styles["tautan-logo"]}>
            <LogoMyRepublic />
          </Link>
          <span className={styles["label-brand-admin"]}>Admin CMS</span>
        </div>

        <nav aria-label="Navigasi Admin">
          <IsiSidebarAdmin sesi={sesi} daftarMenu={daftarMenu} pathname={pathname} />
        </nav>
      </aside>

      {drawerTerbuka ? (
        <div className={styles["drawer-wadah"]}>
          <div
            role="presentation"
            className={styles["drawer-backdrop"]}
            onClick={() => setDrawerTerbuka(false)}
          />
          <nav
            ref={drawerRef}
            id="drawer-admin-nav"
            aria-label="Navigasi Admin Mobile"
            className={styles["drawer-panel"]}
          >
            <IsiSidebarAdmin
              sesi={sesi}
              daftarMenu={daftarMenu}
              pathname={pathname}
              onKlikTautan={() => setDrawerTerbuka(false)}
            />
          </nav>
        </div>
      ) : null}

      <main id="konten-admin" tabIndex={-1} className={styles["area-utama"]}>
        <div className={styles["wadah-konten"]}>
          <header className={styles["header-konten"]}>
            <div className={styles["kepala-judul"]}>
              <div>
                <h1 className={styles["judul-halaman"]}>{judulHalaman}</h1>
                {deskripsiHalaman ? (
                  <p className={styles["deskripsi-halaman"]}>{deskripsiHalaman}</p>
                ) : null}
              </div>

              <div className={styles["info-pengguna-atas"]}>
                <span className={`${styles["badge-peran"]} ${KELAS_BADGE_PERAN[sesi.peran]}`}>
                  {LABEL_PERAN[sesi.peran]}
                </span>
                <span className={styles["email-pengguna-atas"]}>{sesi.email}</span>
              </div>
            </div>
          </header>

          {children}
        </div>
      </main>
    </div>
  );
}
