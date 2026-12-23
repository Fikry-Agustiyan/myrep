"use client";

import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import { useEffect, useState } from "react";
import styles from "./sticky-cta-mobile.module.css";

export function StickyCtaMobile({ nomorWaSales }: { nomorWaSales: string }) {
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

  if (footerTerlihat) {
    return null;
  }

  return (
    <div className={styles["wadah-sticky"]}>
      <a
        href={buatTautanWa(
          nomorWaSales,
          "Halo Sales MyRepublic, saya ingin berlangganan MyRepublic."
        )}
        target="_blank"
        rel="noopener noreferrer"
        className={styles["tombol-sticky"]}
      >
        Langganan via WhatsApp
      </a>
    </div>
  );
}
