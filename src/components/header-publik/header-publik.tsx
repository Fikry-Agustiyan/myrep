"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as MouseEventReact,
} from "react";
import { ChevronDown, Menu, MessageCircle, X } from "lucide-react";
import { buatTautanWaUmum } from "@/lib/whatsapp/buat-tautan-wa";
import { LogoMyRepublic } from "./logo-myrepublic";
import styles from "./header-publik.module.css";
import { CtaWa } from "@/components/whatsapp/cta-wa";
import { useKunciDrawer } from "@/components/drawer/use-kunci-drawer";

const TAUTAN_PAKET = [
  { label: "Internet Fiber", href: "/paket" },
  { label: "Internet + Streaming", href: "/paket?kategori=internet_streaming" },
  { label: "Combo TV", href: "/paket?kategori=internet_tv" },
  { label: "MyGamer", href: "/mygamer" },
  { label: "MyRepublic Air", href: "/air" },
  { label: "Add-on", href: "/addon" },
  { label: "Channel TV & OTT", href: "/channel-ott" },
];

function statusNav(pathname: string, href: string): "page" | "true" | undefined {
  if (href.includes("?")) return undefined;
  if (pathname === href) return "page";
  if (pathname.startsWith(`${href}/`)) return "true";
  return undefined;
}

export function HeaderPublik({
  nomorWaSales,
  namaKontak,
  pesanPembukaUmum,
}: {
  nomorWaSales: string | null;
  namaKontak?: string | null;
  pesanPembukaUmum?: string | null;
}) {
  const pathname = usePathname() ?? "";
  const paketAktif =
    statusNav(pathname, "/paket") !== undefined ||
    ["/mygamer", "/air", "/addon", "/channel-ott"].includes(pathname);
  const [dropdownTerbuka, setDropdownTerbuka] = useState(false);
  const [drawerPathname, setDrawerPathname] = useState<string | null>(null);
  if (drawerPathname !== null && drawerPathname !== pathname) {
    setDrawerPathname(null);
  }
  const drawerTerbuka = drawerPathname === pathname;
  const setDrawerTerbuka = useCallback(
    (terbuka: boolean) => {
      setDrawerPathname(terbuka ? pathname : null);
    },
    [pathname]
  );
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const tombolDropdownRef = useRef<HTMLButtonElement | null>(null);
  const tombolDrawerRef = useRef<HTMLButtonElement | null>(null);
  const tautanLogoRef = useRef<HTMLAnchorElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const drawerPernahTerbukaRef = useRef(false);
  const pathnameSebelumRef = useRef(pathname);
  const tautanWa = buatTautanWaUmum(
    { nomorWa: nomorWaSales, namaKontak, pesanPembukaUmum },
    "Halo Sales MyRepublic, saya ingin bertanya mengenai layanan dan promo MyRepublic."
  );

  function tanganiKlikTautanDrawer(event: MouseEventReact<HTMLAnchorElement>, href: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    if (new URL(href, window.location.origin).pathname === pathname) {
      setDrawerTerbuka(false);
    }
  }

  useEffect(() => {
    function tanganiKlikLuar(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownTerbuka(false);
      }
    }
    function tanganiEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return;
      }
      if (dropdownRef.current?.contains(document.activeElement)) {
        setDropdownTerbuka(false);
        tombolDropdownRef.current?.focus();
      } else {
        setDropdownTerbuka(false);
      }
      setDrawerTerbuka(false);
    }
    document.addEventListener("mousedown", tanganiKlikLuar);
    document.addEventListener("keydown", tanganiEscape);
    return () => {
      document.removeEventListener("mousedown", tanganiKlikLuar);
      document.removeEventListener("keydown", tanganiEscape);
    };
  }, [setDrawerTerbuka]);

  useEffect(() => {
    if (drawerTerbuka) {
      drawerPernahTerbukaRef.current = true;
      drawerRef.current?.querySelector<HTMLElement>('[aria-label="Tutup menu"]')?.focus();
    } else if (drawerPernahTerbukaRef.current) {
      if (pathnameSebelumRef.current !== pathname) {
        drawerPernahTerbukaRef.current = false;
      } else {
        tombolDrawerRef.current?.focus();
      }
    }
    pathnameSebelumRef.current = pathname;
  }, [drawerTerbuka, pathname]);

  useKunciDrawer(
    drawerTerbuka,
    drawerRef,
    tombolDrawerRef,
    "#konten-utama, footer, a[href='#konten-utama'], header a[href='/'], #wa-navbar-mobile"
  );

  useEffect(() => {
    if (!drawerTerbuka) {
      return;
    }
    function tanganiPopstate() {
      drawerPernahTerbukaRef.current = false;
      setDrawerTerbuka(false);
    }
    window.addEventListener("popstate", tanganiPopstate);
    return () => window.removeEventListener("popstate", tanganiPopstate);
  }, [drawerTerbuka, setDrawerTerbuka]);

  useEffect(() => {
    if (!drawerTerbuka || typeof window.matchMedia !== "function") {
      return;
    }
    const kueriDesktop = window.matchMedia("(min-width: 1280px)");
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
        tautanLogoRef.current?.focus({ preventScroll: true });
      }
    };
    tutupDiDesktop();
    kueriDesktop.addEventListener("change", tutupDiDesktop);
    return () => kueriDesktop.removeEventListener("change", tutupDiDesktop);
  }, [drawerTerbuka, setDrawerTerbuka]);

  return (
    <>
      <header className={styles["navbar"]}>
        <div className={styles["wadah-dalam"]}>
          <Link
            ref={tautanLogoRef}
            href="/"
            className={styles["tautan-logo"]}
            aria-label="Beranda MyRepublic"
          >
            <LogoMyRepublic />
          </Link>
          <nav aria-label="Navigasi Utama" className={styles["nav-desktop"]}>
            <Link
              href="/"
              aria-current={pathname === "/" ? "page" : undefined}
              className={`${styles["tautan-nav"]} ${pathname === "/" ? styles["tautan-nav-aktif"] : ""}`}
            >
              Beranda
            </Link>
            <div
              ref={dropdownRef}
              className={styles["wadah-dropdown"]}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  setDropdownTerbuka(false);
                }
              }}
              onKeyDown={(event) => {
                const item = Array.from(
                  dropdownRef.current?.querySelectorAll<HTMLAnchorElement>(
                    "#menu-dropdown-paket a[href]"
                  ) ?? []
                );
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  if (!dropdownTerbuka) {
                    setDropdownTerbuka(true);
                    const arahBawah = event.key === "ArrowDown";
                    requestAnimationFrame(() => {
                      const itemBaru = Array.from(
                        dropdownRef.current?.querySelectorAll<HTMLAnchorElement>(
                          "#menu-dropdown-paket a[href]"
                        ) ?? []
                      );
                      (arahBawah ? itemBaru[0] : itemBaru[itemBaru.length - 1])?.focus();
                    });
                    return;
                  }
                  const indeks = item.indexOf(document.activeElement as HTMLAnchorElement);
                  const berikut =
                    event.key === "ArrowDown"
                      ? item[(indeks + 1) % item.length]
                      : item[indeks <= 0 ? item.length - 1 : indeks - 1];
                  berikut?.focus();
                } else if (event.key === "Home" && dropdownTerbuka) {
                  event.preventDefault();
                  item[0]?.focus();
                } else if (event.key === "End" && dropdownTerbuka) {
                  event.preventDefault();
                  item[item.length - 1]?.focus();
                }
              }}
            >
              <button
                ref={tombolDropdownRef}
                type="button"
                aria-haspopup="true"
                className={`${styles["tombol-dropdown"]} ${paketAktif ? styles["tombol-dropdown-aktif"] : ""}`}
                aria-current={paketAktif ? "true" : undefined}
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
                      aria-current={statusNav(pathname, item.href)}
                      className={`${styles["item-dropdown"]} ${statusNav(pathname, item.href) ? styles["item-dropdown-aktif"] : ""}`}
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
              aria-current={statusNav(pathname, "/promo")}
              className={`${styles["tautan-nav"]} ${statusNav(pathname, "/promo") ? styles["tautan-nav-aktif"] : ""}`}
            >
              Promo
            </Link>
            <Link
              href="/bisnis"
              aria-current={statusNav(pathname, "/bisnis")}
              className={`${styles["tautan-nav"]} ${statusNav(pathname, "/bisnis") ? styles["tautan-nav-aktif"] : ""}`}
            >
              Business
            </Link>
            <Link
              href="/bantuan"
              aria-current={pathname === "/faq" ? "true" : statusNav(pathname, "/bantuan")}
              className={`${styles["tautan-nav"]} ${statusNav(pathname, "/bantuan") || pathname === "/faq" ? styles["tautan-nav-aktif"] : ""}`}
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
          <div className={styles["grup-bar-mobile"]}>
            <div id="wa-navbar-mobile">
              <CtaWa
                href={tautanWa}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WA Sales, chat WhatsApp Sales"
                className={`${styles["tombol-cta"]} ${styles["cta-bar-mobile"]}`}
              >
                <MessageCircle size={16} aria-hidden="true" />
                <span className={styles["label-wa-pendek"]}>WA Sales</span>
                <span className={styles["label-wa-panjang"]}>WhatsApp Sales</span>
              </CtaWa>
            </div>
            <button
              ref={tombolDrawerRef}
              type="button"
              className={styles["tombol-hamburger"]}
              aria-expanded={drawerTerbuka}
              aria-controls="drawer-navigasi-publik"
              aria-label={drawerTerbuka ? "Tutup menu navigasi" : "Buka menu navigasi"}
              onClick={() => setDrawerTerbuka(!drawerTerbuka)}
            >
              {drawerTerbuka ? (
                <X size={24} aria-hidden="true" />
              ) : (
                <Menu size={24} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>
      {drawerTerbuka ? (
        <nav
          ref={drawerRef}
          id="drawer-navigasi-publik"
          aria-label="Navigasi Mobile"
          className={styles["drawer-mobile"]}
        >
          <button
            type="button"
            className={styles["tombol-tutup-drawer"]}
            aria-label="Tutup menu"
            onClick={() => setDrawerTerbuka(false)}
          >
            <X size={24} aria-hidden="true" />
            <span>Tutup</span>
          </button>
          <Link
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            className={`${styles["tautan-drawer"]} ${pathname === "/" ? styles["tautan-nav-aktif"] : ""}`}
            onClick={(event) => tanganiKlikTautanDrawer(event, "/")}
          >
            Beranda
          </Link>
          <div className={styles["grup-drawer"]}>
            <span
              className={`${styles["judul-grup-drawer"]} ${paketAktif ? styles["judul-grup-drawer-aktif"] : ""}`}
            >
              Paket
            </span>
            {TAUTAN_PAKET.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={statusNav(pathname, item.href)}
                className={`${styles["tautan-drawer"]} ${statusNav(pathname, item.href) ? styles["tautan-nav-aktif"] : ""}`}
                onClick={(event) => tanganiKlikTautanDrawer(event, item.href)}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <Link
            href="/promo"
            aria-current={statusNav(pathname, "/promo")}
            className={`${styles["tautan-drawer"]} ${statusNav(pathname, "/promo") ? styles["tautan-nav-aktif"] : ""}`}
            onClick={(event) => tanganiKlikTautanDrawer(event, "/promo")}
          >
            Promo
          </Link>
          <Link
            href="/bisnis"
            aria-current={statusNav(pathname, "/bisnis")}
            className={`${styles["tautan-drawer"]} ${statusNav(pathname, "/bisnis") ? styles["tautan-nav-aktif"] : ""}`}
            onClick={(event) => tanganiKlikTautanDrawer(event, "/bisnis")}
          >
            Business
          </Link>
          <Link
            href="/bantuan"
            aria-current={pathname === "/faq" ? "true" : statusNav(pathname, "/bantuan")}
            className={`${styles["tautan-drawer"]} ${statusNav(pathname, "/bantuan") || pathname === "/faq" ? styles["tautan-nav-aktif"] : ""}`}
            onClick={(event) => tanganiKlikTautanDrawer(event, "/bantuan")}
          >
            Bantuan
          </Link>
        </nav>
      ) : null}
    </>
  );
}
