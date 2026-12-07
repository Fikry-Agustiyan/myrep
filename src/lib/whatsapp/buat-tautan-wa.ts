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

export function formatNomorWaLokal(nomorWa: string): string {
  const bersih = nomorWa.trim().replace(/[\s\-().]/g, "");
  if (bersih.startsWith("+628")) {
    return `0${bersih.slice(3)}`;
  }
  if (bersih.startsWith("628")) {
    return `0${bersih.slice(2)}`;
  }
  return bersih;
}

export function buatTautanWa(nomorWa: string, pesan: string): string {
  const ternormalisasi = normalisasiNomorWa(nomorWa);
  let nomor = ternormalisasi;

  if (!nomor) {
    const bersih = nomorWa.trim().replace(/[\s\-().]/g, "");
    if (bersih.startsWith("+62")) {
      nomor = bersih.slice(1).replace(/\D/g, "");
    } else if (bersih.startsWith("08")) {
      nomor = `62${bersih.slice(1)}`.replace(/\D/g, "");
    } else {
      nomor = bersih.replace(/\D/g, "");
    }
  }

  const pesanTerbatas = pesan.slice(0, BATAS_KARAKTER_PESAN_WA);
  return `https://wa.me/${nomor}?text=${encodeURIComponent(pesanTerbatas)}`;
}
