"use client";

import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import styles from "./sticky-cta-mobile.module.css";
import { CtaWa } from "@/components/whatsapp/cta-wa";

export function StickyCtaMobile({ nomorWaSales }: { nomorWaSales: string | null }) {
  const pathname = usePathname();
  const [footerTerlihat, setFooterTerlihat] = useState(false);
  useEffect(() => {
    const elemenFooter = document.getElementById("footer-publik");
    if (!elemenFooter) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entri = entries[0];
        if (entri) {
          setFooterTerlihat(entri.isIntersecting);
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(elemenFooter);

    return () => {
      observer.disconnect();
    };
  }, []);

  if (footerTerlihat || /^\/(promo|bisnis|bantuan)(\/|$)/.test(pathname)) {
    return null;
  }

  return (
    <div className={styles["wadah-sticky"]}>
      <CtaWa
        href={buatTautanWa(
          nomorWaSales,
          "Halo Sales MyRepublic, saya ingin berlangganan MyRepublic."
        )}
        target="_blank"
        rel="noopener noreferrer"
        className={styles["tombol-sticky"]}
      >
        Langganan via WhatsApp
      </CtaWa>
    </div>
  );
}
