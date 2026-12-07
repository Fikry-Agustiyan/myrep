"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./sticky-cta-mobile.module.css";

export function StickyCtaMobile() {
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
      <Link href="/daftar" className={styles["tombol-sticky"]}>
        Langganan Sekarang
      </Link>
    </div>
  );
}
