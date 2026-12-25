"use client";

import { useEffect, useRef, type FormEvent, type MouseEvent } from "react";

export function pindahFokusKeTombolSubmit(event: FormEvent<HTMLFormElement>): void {
  const aktif = document.activeElement;
  if (aktif instanceof HTMLElement && event.currentTarget.contains(aktif)) {
    event.currentTarget
      .querySelector<HTMLElement>('button[type="submit"], input[type="submit"]')
      ?.focus({ preventScroll: true });
  }
}

interface InfoPemicuForm {
  elemen: HTMLElement;
  label: string | null;
  teks: string;
}

function buatInfoPemicu(elemen: HTMLElement): InfoPemicuForm {
  return {
    elemen,
    label: elemen.getAttribute("aria-label"),
    teks: elemen.textContent?.trim().replace(/\s+/g, " ") ?? "",
  };
}

function cariPemicuTampil(info: InfoPemicuForm): HTMLElement | null {
  if (info.elemen.isConnected) {
    return info.elemen;
  }
  const kandidat = Array.from(document.querySelectorAll<HTMLElement>("button, a[href]")).filter(
    (elemen) => !elemen.closest("[hidden]")
  );
  return (
    kandidat.find(
      (elemen) => info.label !== null && elemen.getAttribute("aria-label") === info.label
    ) ??
    kandidat.find(
      (elemen) => info.teks !== "" && elemen.textContent?.trim().replace(/\s+/g, " ") === info.teks
    ) ??
    null
  );
}

export function useFokusJudulForm(kunciForm: string | null) {
  const refJudulForm = useRef<HTMLHeadingElement>(null);
  const refPemicuForm = useRef<InfoPemicuForm | null>(null);
  const kunciSebelumnyaRef = useRef<string | null>(null);

  function catatPemicuForm(event: MouseEvent<HTMLElement>): void {
    refPemicuForm.current = buatInfoPemicu(event.currentTarget);
  }

  useEffect(() => {
    const kunciSebelumnya = kunciSebelumnyaRef.current;
    kunciSebelumnyaRef.current = kunciForm;

    if (kunciForm !== null && kunciForm !== kunciSebelumnya) {
      const aktif = document.activeElement;
      if (
        aktif instanceof HTMLElement &&
        aktif !== document.body &&
        aktif.closest("form") === null
      ) {
        refPemicuForm.current = buatInfoPemicu(aktif);
      }
      refJudulForm.current?.focus({ preventScroll: false });
      return;
    }

    if (kunciForm === null && kunciSebelumnya !== null) {
      const infoPemicu = refPemicuForm.current;
      refPemicuForm.current = null;
      const pemicu = infoPemicu ? cariPemicuTampil(infoPemicu) : null;
      if (pemicu) {
        pemicu.focus({ preventScroll: false });
        return;
      }
      const kandidatTambah = Array.from(
        document.querySelectorAll<HTMLElement>("[data-fokus-setelah-hapus]")
      ).filter((elemen) => !elemen.closest("[hidden]"));
      const cadangan =
        kandidatTambah[0] ??
        document.getElementById("konten-admin") ??
        document.querySelector<HTMLElement>("main h1, main h2, h1, h2");
      if (cadangan) {
        if (!cadangan.hasAttribute("tabindex")) {
          cadangan.setAttribute("tabindex", "-1");
        }
        cadangan.focus({ preventScroll: false });
      }
    }
  }, [kunciForm]);

  return { refJudulForm, catatPemicuForm };
}
