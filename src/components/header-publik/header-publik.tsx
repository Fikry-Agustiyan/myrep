"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { LogoMyRepublic } from "./logo-myrepublic";
import styles from "./header-publik.module.css";

const TAUTAN_DROPDOWN_PAKET = [
  { label: "Internet Fiber", href: "/paket" },
  { label: "Combo TV", href: "/paket?kategori=internet_tv" },
  { label: "Internet + Streaming", href: "/paket?kategori=internet_streaming" },
  { label: "MyGamer", href: "/mygamer" },
  { label: "MyRepublic Air", href: "/air" },
  { label: "Add On", href: "/addon" },
];

export function HeaderPublik() {
  const [dropdownTerbuka, setDropdownTerbuka] = useState(false);
  const [drawerTerbuka, setDrawerTerbuka] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function tanganiKlikLuar(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownTerbuka(false);
      }
    }

    function tanganiTombolEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDropdownTerbuka(false);
        setDrawerTerbuka(false);
      }
    }

    document.addEventListener("mousedown", tanganiKlikLuar);
    document.addEventListener("keydown", tanganiTombolEscape);

    return () => {
      document.removeEventListener("mousedown", tanganiKlikLuar);
      document.removeEventListener("keydown", tanganiTombolEscape);
    };
  }, []);

  return (
    <>
      <header className={styles["navbar"]}>
        <div className={styles["wadah-dalam"]}>
          <Link href="/" className={styles["tautan-logo"]}>
            <LogoMyRepublic />
          </Link>

          <nav aria-label="Navigasi Utama" className={styles["nav-desktop"]}>
            <Link href="/paket?segmen=residensial" className={styles["tautan-nav"]}>
              Residensial
            </Link>
            <Link href="/paket?segmen=apartemen" className={styles["tautan-nav"]}>
              Apartemen
            </Link>
            <Link href="/bisnis" className={styles["tautan-nav"]}>
              Bisnis
            </Link>

            <div ref={dropdownRef} className={styles["wadah-dropdown"]}>
              <button
                type="button"
                className={styles["tombol-dropdown"]}
                aria-expanded={dropdownTerbuka}
                aria-controls={dropdownTerbuka ? "menu-dropdown-paket" : undefined}
                onClick={() => setDropdownTerbuka((sebelum) => !sebelum)}
              >
                <span>Paket</span>
                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className={`${styles["ikon-panah"]} ${
                    dropdownTerbuka ? styles["ikon-panah-terbuka"] : ""
                  }`}
                />
              </button>
              {dropdownTerbuka ? (
                <div id="menu-dropdown-paket" className={styles["panel-dropdown"]}>
                  {TAUTAN_DROPDOWN_PAKET.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={styles["item-dropdown"]}
                      onClick={() => setDropdownTerbuka(false)}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

            <Link href="/promo" className={styles["tautan-nav"]}>
              Promo
            </Link>
            <Link href="/berita" className={styles["tautan-nav"]}>
              Berita
            </Link>
            <Link href="/tentang-kami" className={styles["tautan-nav"]}>
              Tentang Kami
            </Link>
            <Link href="/cek-lokasi" className={styles["tautan-nav"]}>
              Cek Lokasi
            </Link>
            <Link href="/daftar" className={styles["tombol-cta"]}>
              Langganan Sekarang
            </Link>
          </nav>

          <button
            type="button"
            className={styles["tombol-hamburger"]}
            aria-expanded={drawerTerbuka}
            aria-controls={drawerTerbuka ? "drawer-navigasi-publik" : undefined}
            aria-label={drawerTerbuka ? "Tutup menu navigasi" : "Buka menu navigasi"}
            onClick={() => setDrawerTerbuka((sebelum) => !sebelum)}
          >
            {drawerTerbuka ? (
              <X size={24} aria-hidden="true" />
            ) : (
              <Menu size={24} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {drawerTerbuka ? (
        <nav
          id="drawer-navigasi-publik"
          aria-label="Navigasi Mobile"
          className={styles["drawer-mobile"]}
        >
          <Link
            href="/paket?segmen=residensial"
            className={styles["tautan-drawer"]}
            onClick={() => setDrawerTerbuka(false)}
          >
            Residensial
          </Link>
          <Link
            href="/paket?segmen=apartemen"
            className={styles["tautan-drawer"]}
            onClick={() => setDrawerTerbuka(false)}
          >
            Apartemen
          </Link>
          <Link
            href="/bisnis"
            className={styles["tautan-drawer"]}
            onClick={() => setDrawerTerbuka(false)}
          >
            Bisnis
          </Link>

          <div className={styles["grup-drawer"]}>
            <span className={styles["judul-grup-drawer"]}>Paket</span>
            {TAUTAN_DROPDOWN_PAKET.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={styles["tautan-drawer"]}
                onClick={() => setDrawerTerbuka(false)}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <Link
            href="/promo"
            className={styles["tautan-drawer"]}
            onClick={() => setDrawerTerbuka(false)}
          >
            Promo
          </Link>
          <Link
            href="/berita"
            className={styles["tautan-drawer"]}
            onClick={() => setDrawerTerbuka(false)}
          >
            Berita
          </Link>
          <Link
            href="/tentang-kami"
            className={styles["tautan-drawer"]}
            onClick={() => setDrawerTerbuka(false)}
          >
            Tentang Kami
          </Link>
          <Link
            href="/cek-lokasi"
            className={styles["tautan-drawer"]}
            onClick={() => setDrawerTerbuka(false)}
          >
            Cek Lokasi
          </Link>

          <Link
            href="/daftar"
            className={`${styles["tombol-cta"]} ${styles["cta-drawer"]}`}
            onClick={() => setDrawerTerbuka(false)}
          >
            Langganan Sekarang
          </Link>
        </nav>
      ) : null}
    </>
  );
}
