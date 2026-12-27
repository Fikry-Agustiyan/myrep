"use client";

import { useEffect, type RefObject } from "react";

const SELEKTOR_FOKUSABEL =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useKunciDrawer(
  terbuka: boolean,
  drawerRef: RefObject<HTMLElement | null>,
  tombolRef: RefObject<HTMLButtonElement | null>,
  selektorInert: string
) {
  useEffect(() => {
    if (!terbuka) {
      return;
    }
    const elemenInert = Array.from(document.querySelectorAll<HTMLElement>(selektorInert)).filter(
      (elemen) => !drawerRef.current?.contains(elemen) && elemen !== tombolRef.current
    );
    const inertSebelumnya = elemenInert.map((elemen) => Boolean(elemen.inert));
    for (const elemen of elemenInert) {
      elemen.inert = true;
    }
    const overflowHtmlSebelumnya = document.documentElement.style.overflow;
    const overflowBodySebelumnya = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    function tanganiTab(event: KeyboardEvent) {
      if (event.key !== "Tab") {
        return;
      }
      const fokusabel = [
        ...(tombolRef.current ? [tombolRef.current] : []),
        ...Array.from(drawerRef.current?.querySelectorAll<HTMLElement>(SELEKTOR_FOKUSABEL) ?? []),
      ].filter((elemen) => {
        const gaya = window.getComputedStyle(elemen);
        return gaya.display !== "none" && gaya.visibility !== "hidden";
      });
      if (fokusabel.length === 0) {
        event.preventDefault();
        return;
      }
      const pertama = fokusabel[0];
      const terakhir = fokusabel[fokusabel.length - 1];
      if (event.shiftKey && document.activeElement === pertama) {
        event.preventDefault();
        terakhir.focus();
      } else if (!event.shiftKey && document.activeElement === terakhir) {
        event.preventDefault();
        pertama.focus();
      } else if (!fokusabel.includes(document.activeElement as HTMLElement)) {
        event.preventDefault();
        pertama.focus();
      }
    }

    document.addEventListener("keydown", tanganiTab, true);
    return () => {
      document.removeEventListener("keydown", tanganiTab, true);
      elemenInert.forEach((elemen, indeks) => {
        elemen.inert = inertSebelumnya[indeks];
      });
      document.documentElement.style.overflow = overflowHtmlSebelumnya;
      document.body.style.overflow = overflowBodySebelumnya;
    };
  }, [terbuka, drawerRef, tombolRef, selektorInert]);
}
