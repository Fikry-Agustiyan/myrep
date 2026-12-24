"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, MessageCircle, X } from "lucide-react";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import { LogoMyRepublic } from "./logo-myrepublic";
import styles from "./header-publik.module.css";
import { CtaWa } from "@/components/whatsapp/cta-wa";

const TAUTAN_PAKET = [
  { label: "Internet Fiber", href: "/paket" },
  { label: "Internet + Streaming", href: "/paket?kategori=internet_streaming" },
  { label: "Combo TV", href: "/paket?kategori=internet_tv" },
  { label: "MyGamer", href: "/mygamer" },
  { label: "MyRepublic Air", href: "/air" },
  { label: "Add On", href: "/addon" },
];

export function HeaderPublik({ nomorWaSales }: { nomorWaSales: string | null }) {
  const pathname = usePathname();
  const [dropdownTerbuka, setDropdownTerbuka] = useState(false);
  const [drawerTerbuka, setDrawerTerbuka] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const tautanWa = buatTautanWa(
    nomorWaSales,
    "Halo Sales MyRepublic, saya ingin bertanya mengenai layanan dan promo MyRepublic."
  );

  useEffect(() => {
    function tanganiKlikLuar(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownTerbuka(false);
      }
    }
    function tanganiEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDropdownTerbuka(false);
        setDrawerTerbuka(false);
      }
    }
    document.addEventListener("mousedown", tanganiKlikLuar);
    document.addEventListener("keydown", tanganiEscape);
    return () => {
      document.removeEventListener("mousedown", tanganiKlikLuar);
      document.removeEventListener("keydown", tanganiEscape);
    };
  }, []);

  return (
    <>
      <header className={styles["navbar"]}>
        <div className={styles["wadah-dalam"]}>
          <Link href="/" className={styles["tautan-logo"]} aria-label="Beranda MyRepublic">
            <LogoMyRepublic />
          </Link>
          <nav aria-label="Navigasi Utama" className={styles["nav-desktop"]}>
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
                  className={`${styles["ikon-panah"]} ${dropdownTerbuka ? styles["ikon-panah-terbuka"] : ""}`}
                />
              </button>
              {dropdownTerbuka ? (
                <div id="menu-dropdown-paket" className={styles["panel-dropdown"]}>
                  {TAUTAN_PAKET.map((item) => (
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
            <Link
              href="/promo"
              aria-current={pathname === "/promo" ? "page" : undefined}
              className={`${styles["tautan-nav"]} ${pathname === "/promo" ? styles["tautan-nav-aktif"] : ""}`}
            >
              Promo
            </Link>
            <Link
              href="/bisnis"
              aria-current={pathname === "/bisnis" ? "page" : undefined}
              className={`${styles["tautan-nav"]} ${pathname === "/bisnis" ? styles["tautan-nav-aktif"] : ""}`}
            >
              Business
            </Link>
            <Link
              href="/bantuan"
              aria-current={pathname === "/bantuan" ? "page" : undefined}
              className={`${styles["tautan-nav"]} ${pathname === "/bantuan" ? styles["tautan-nav-aktif"] : ""}`}
            >
              Bantuan
            </Link>
            <CtaWa
              href={tautanWa}
              target="_blank"
              rel="noopener noreferrer"
              className={styles["tombol-cta"]}
            >
              <MessageCircle size={16} aria-hidden="true" />
              <span>WhatsApp Sales</span>
            </CtaWa>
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
          <div className={styles["grup-drawer"]}>
            <span className={styles["judul-grup-drawer"]}>Paket</span>
            {TAUTAN_PAKET.map((item) => (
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
            aria-current={pathname === "/promo" ? "page" : undefined}
            className={`${styles["tautan-drawer"]} ${pathname === "/promo" ? styles["tautan-nav-aktif"] : ""}`}
            onClick={() => setDrawerTerbuka(false)}
          >
            Promo
          </Link>
          <Link
            href="/bisnis"
            aria-current={pathname === "/bisnis" ? "page" : undefined}
            className={`${styles["tautan-drawer"]} ${pathname === "/bisnis" ? styles["tautan-nav-aktif"] : ""}`}
            onClick={() => setDrawerTerbuka(false)}
          >
            Business
          </Link>
          <Link
            href="/bantuan"
            aria-current={pathname === "/bantuan" ? "page" : undefined}
            className={`${styles["tautan-drawer"]} ${pathname === "/bantuan" ? styles["tautan-nav-aktif"] : ""}`}
            onClick={() => setDrawerTerbuka(false)}
          >
            Bantuan
          </Link>
          <CtaWa
            href={tautanWa}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles["tombol-cta"]} ${styles["cta-drawer"]}`}
            onClick={() => setDrawerTerbuka(false)}
          >
            <MessageCircle size={16} aria-hidden="true" />
            <span>WhatsApp Sales</span>
          </CtaWa>
        </nav>
      ) : null}
    </>
  );
}
