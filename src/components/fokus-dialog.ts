const SELEKTOR_FOKUSABEL = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

function isElemenTerlihat(elemen: HTMLElement): boolean {
  if (elemen.closest("[hidden]")) {
    return false;
  }

  const gaya = window.getComputedStyle(elemen);
  if (gaya.display === "none" || gaya.visibility === "hidden") {
    return false;
  }

  if (document.documentElement.getClientRects().length > 0) {
    return (
      elemen.offsetParent !== null ||
      elemen.getClientRects().length > 0 ||
      elemen === document.activeElement
    );
  }

  return true;
}

export function tanganiTabModalTerbuka(event: KeyboardEvent, kontainer: HTMLElement | null): void {
  if (event.key !== "Tab" || !kontainer) {
    return;
  }

  const kandidat = kontainer.querySelectorAll<HTMLElement>(SELEKTOR_FOKUSABEL);
  const daftarFokusabel = Array.from(kandidat).filter(isElemenTerlihat);

  if (daftarFokusabel.length === 0) {
    return;
  }

  const pertama = daftarFokusabel[0];
  const terakhir = daftarFokusabel[daftarFokusabel.length - 1];
  const aktif = document.activeElement;

  if (event.shiftKey) {
    if (aktif === pertama || aktif === kontainer || !kontainer.contains(aktif)) {
      event.preventDefault();
      terakhir.focus();
    }
    return;
  }

  if (aktif === terakhir || !kontainer.contains(aktif)) {
    event.preventDefault();
    pertama.focus();
  }
}
