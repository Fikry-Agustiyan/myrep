export const BATAS_KARAKTER_PESAN_WA = 1500;

const REGEX_NOMOR_WA_INTERNASIONAL = /^628[1-9][0-9]{7,11}$/;

export function normalisasiNomorWa(masukan: string): string | null {
  const bersih = masukan.trim().replace(/[\s\-().]/g, "");
  let kandidat = bersih;

  if (bersih.startsWith("+62")) {
    kandidat = bersih.slice(1);
  } else if (bersih.startsWith("08")) {
    kandidat = `62${bersih.slice(1)}`;
  }

  if (!REGEX_NOMOR_WA_INTERNASIONAL.test(kandidat)) {
    return null;
  }

  return kandidat;
}

export function formatNomorWaLokal(nomorWa: string | null | undefined): string {
  if (!nomorWa) return "Belum diatur";
  const bersih = nomorWa.trim().replace(/[\s\-().]/g, "");
  if (bersih.startsWith("+628")) {
    return `0${bersih.slice(3)}`;
  }
  if (bersih.startsWith("628")) {
    return `0${bersih.slice(2)}`;
  }
  return bersih;
}

export function buatTautanWa(nomorWa: string | null | undefined, pesan: string): string | null {
  const nomor = nomorWa ? normalisasiNomorWa(nomorWa) : null;
  if (!nomor) return null;

  const pesanTerbatas = pesan.slice(0, BATAS_KARAKTER_PESAN_WA);
  return `https://wa.me/${nomor}?text=${encodeURIComponent(pesanTerbatas)}`;
}
