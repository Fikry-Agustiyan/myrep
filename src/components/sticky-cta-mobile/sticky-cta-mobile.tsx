"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import styles from "./sticky-cta-mobile.module.css";

function langgananCompareTray(callback: () => void) {
  const observer = new MutationObserver(() => {
    callback();
  });

  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ["data-compare-tray-aktif"],
  });

  return () => {
    observer.disconnect();
  };
}

function bacaCompareTrayKlien(): boolean {
  return document.body.dataset.compareTrayAktif === "true";
}

function bacaCompareTrayServer(): boolean {
  return false;
}

export function StickyCtaMobile() {
  const [footerTerlihat, setFooterTerlihat] = useState(false);
  const compareTrayAktif = useSyncExternalStore(
    langgananCompareTray,
    bacaCompareTrayKlien,
    bacaCompareTrayServer
  );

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

  if (footerTerlihat || compareTrayAktif) {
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
