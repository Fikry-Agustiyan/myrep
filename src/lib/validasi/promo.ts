const REGEX_TEKS_INTERNAL_PROMO =
  /hasil pencarian\s+myrepublic\.co\.id|dicatat apa adanya|selisih tanggal|konflik tanggal|halaman asli|info promo menyebut|s&k menyebut|tidak tercantum[^.]*\b(hasil|halaman|pencarian)\b|verifikasi visual|gambar_url|catatan internal|\bcatatan audit\b|\baudit internal\b|\bDOM\s*\/|\bDOM yang diperiksa\b|\bindeks DOM\b|\binspeksi DOM\b|^\s*kartu promo di halaman\b|,\s*kategori paket\.?\s*$|^\s*partnership\s*,\s*khusus\b/i;

const NAMA_BULAN_SINGKAT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agt",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export type StatusPromo = "aktif" | "berakhir" | "belum_dimulai" | "periode_belum_tercantum";

export function ambilTanggalHariIniJakarta(tanggal: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(tanggal);
}

export function isTeksPublikPromoAman(teks: string | null | undefined): boolean {
  return !teks || !REGEX_TEKS_INTERNAL_PROMO.test(teks);
}

export function ambilStatusPromo(
  periodeMulai: string | null,
  periodeSelesai: string | null,
  hariIniJakarta: string
): StatusPromo {
  if (periodeSelesai && periodeSelesai < hariIniJakarta) {
    return "berakhir";
  }
  if (periodeMulai && periodeMulai > hariIniJakarta) {
    return "belum_dimulai";
  }
  if (!periodeSelesai) {
    return "periode_belum_tercantum";
  }
  return "aktif";
}

export function isPromoTayangPublik(
  periodeMulai: string | null,
  periodeSelesai: string | null,
  hariIniJakarta: string
): boolean {
  const status = ambilStatusPromo(periodeMulai, periodeSelesai, hariIniJakarta);
  return status === "aktif" || status === "periode_belum_tercantum";
}

export function isPromoAktif(
  periodeMulai: string | null,
  periodeSelesai: string | null,
  hariIniJakarta: string
): boolean {
  return ambilStatusPromo(periodeMulai, periodeSelesai, hariIniJakarta) === "aktif";
}

export function formatRingkasanStatusPromo(
  daftarPromo: ReadonlyArray<{ periodeMulai: string | null; periodeSelesai: string | null }>,
  hariIniJakarta: string
): string {
  const jumlah: Record<StatusPromo, number> = {
    aktif: 0,
    periode_belum_tercantum: 0,
    belum_dimulai: 0,
    berakhir: 0,
  };
  for (const promo of daftarPromo) {
    jumlah[ambilStatusPromo(promo.periodeMulai, promo.periodeSelesai, hariIniJakarta)] += 1;
  }
  return `${jumlah.aktif} aktif, ${jumlah.periode_belum_tercantum} cek periode, ${jumlah.belum_dimulai} belum mulai, ${jumlah.berakhir} berakhir, ${daftarPromo.filter((promo) => isPromoTayangPublik(promo.periodeMulai, promo.periodeSelesai, hariIniJakarta)).length} tayang publik`;
}

function parseTanggalIso(tanggal: string | null): [number, number, number] | null {
  if (!tanggal || !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
    return null;
  }
  const [tahun, bulan, hari] = tanggal.split("-").map(Number);
  const hasil = new Date(Date.UTC(tahun, bulan - 1, hari));
  return hasil.getUTCFullYear() === tahun &&
    hasil.getUTCMonth() === bulan - 1 &&
    hasil.getUTCDate() === hari
    ? [tahun, bulan, hari]
    : null;
}

function formatTanggal([tahun, bulan, hari]: [number, number, number]): string {
  return `${hari} ${NAMA_BULAN_SINGKAT[bulan - 1]} ${tahun}`;
}

export function formatPeriodePromoPublik(
  periodeMulai: string | null,
  periodeSelesai: string | null,
  periodeMentah?: string
): string {
  const labelPeriode = periodeMentah?.trim();
  const selesai = parseTanggalIso(periodeSelesai);
  const mulai =
    labelPeriode && !isTeksPublikPromoAman(labelPeriode) && selesai
      ? null
      : parseTanggalIso(periodeMulai);
  if ((!mulai || !selesai) && labelPeriode && isTeksPublikPromoAman(labelPeriode)) {
    return labelPeriode;
  }
  if (mulai && selesai) {
    if (mulai[0] === selesai[0] && mulai[1] === selesai[1]) {
      return `${mulai[2]}–${formatTanggal(selesai)}`;
    }
    if (mulai[0] === selesai[0]) {
      return `${mulai[2]} ${NAMA_BULAN_SINGKAT[mulai[1] - 1]}–${formatTanggal(selesai)}`;
    }
    return `${formatTanggal(mulai)}–${formatTanggal(selesai)}`;
  }
  if (selesai) {
    return `Sampai ${formatTanggal(selesai)}`;
  }
  if (mulai) {
    return `Mulai ${formatTanggal(mulai)}`;
  }
  return "Periode belum tercantum";
}

const REGEX_KALIMAT_TANGGAL_PROMO =
  /\bpendaftaran\b.*\b\d{1,2}\b|\b\d{1,2}\s*(?:[-–—]|s\.?\s*d\.?|sampai)\s*\d{1,2}\s+(?:jan|feb|mar|apr|mei|jun|jul|agt|sep|okt|nov|des|januari|februari|maret|april|juni|juli|agustus|september|oktober|november|desember)\b|\b\d{1,2}\s+(?:jan|feb|mar|apr|mei|jun|jul|agt|sep|okt|nov|des|januari|februari|maret|april|juni|juli|agustus|september|oktober|november|desember)\b.*\b\d{1,2}\s+(?:jan|feb|mar|apr|mei|jun|jul|agt|sep|okt|nov|des|januari|februari|maret|april|juni|juli|agustus|september|oktober|november|desember)\b/i;

function isTitikSingkatanSampaiDengan(teks: string, indeks: number): boolean {
  const sebelum = teks.slice(Math.max(0, indeks - 3), indeks);
  const sesudah = teks.slice(indeks + 1, indeks + 5);
  return (
    (/(?:^|\s)s$/i.test(sebelum) && /^\s*d\./i.test(sesudah)) || /(?:^|\s)s\.\s*d$/i.test(sebelum)
  );
}

function pecahKalimatCatatanPublik(catatanPublik: string): string[] {
  const kalimat: string[] = [];
  let awal = 0;
  for (let indeks = 0; indeks < catatanPublik.length; indeks += 1) {
    const karakter = catatanPublik[indeks];
    if (!".!?".includes(karakter)) {
      continue;
    }
    const sebelum = catatanPublik[indeks - 1] ?? "";
    const sesudah = catatanPublik[indeks + 1] ?? "";
    if (
      karakter === "." &&
      ((/\d/.test(sebelum) && /\d/.test(sesudah)) ||
        isTitikSingkatanSampaiDengan(catatanPublik, indeks))
    ) {
      continue;
    }
    kalimat.push(catatanPublik.slice(awal, indeks + 1).trim());
    awal = indeks + 1;
  }
  if (awal < catatanPublik.length) {
    kalimat.push(catatanPublik.slice(awal).trim());
  }
  return kalimat.filter(Boolean);
}

function bersihkanCatatanPublikPromo(periode: string, catatanPublik: string | null): string | null {
  if (!catatanPublik || !isTeksPublikPromoAman(catatanPublik)) {
    return null;
  }
  if (isTeksPublikPromoAman(periode)) {
    return catatanPublik;
  }
  const kalimatAman = pecahKalimatCatatanPublik(catatanPublik).filter(
    (kalimat) => !REGEX_KALIMAT_TANGGAL_PROMO.test(kalimat)
  );
  return kalimatAman.length > 0 ? kalimatAman.join(" ") : null;
}

export function bersihkanPromoPublik<
  T extends {
    nama: string;
    periode: string;
    periodeMulai: string | null;
    periodeSelesai: string | null;
    catatanPublik: string | null;
    deskripsi: string;
  },
>(promo: T): T {
  return {
    ...promo,
    nama: isTeksPublikPromoAman(promo.nama) ? promo.nama : "Promo MyRepublic",
    periode: formatPeriodePromoPublik(promo.periodeMulai, promo.periodeSelesai, promo.periode),
    catatanPublik: bersihkanCatatanPublikPromo(promo.periode, promo.catatanPublik),
    deskripsi: isTeksPublikPromoAman(promo.deskripsi)
      ? promo.deskripsi
      : "Detail promo dapat dikonfirmasi kepada Sales MyRepublic.",
  };
}

const URUTAN_STATUS_PROMO: Record<StatusPromo, number> = {
  aktif: 0,
  belum_dimulai: 1,
  periode_belum_tercantum: 2,
  berakhir: 3,
};

export function urutkanPromoPublik<
  T extends { periodeMulai: string | null; periodeSelesai: string | null },
>(daftarPromo: T[], hariIniJakarta: string): T[] {
  return [...daftarPromo].sort((a, b) => {
    const selisihStatus =
      URUTAN_STATUS_PROMO[ambilStatusPromo(a.periodeMulai, a.periodeSelesai, hariIniJakarta)] -
      URUTAN_STATUS_PROMO[ambilStatusPromo(b.periodeMulai, b.periodeSelesai, hariIniJakarta)];
    if (selisihStatus !== 0) {
      return selisihStatus;
    }
    const selisihSelesai = (a.periodeSelesai ?? "9999-12-31").localeCompare(
      b.periodeSelesai ?? "9999-12-31"
    );
    if (selisihSelesai !== 0) {
      return selisihSelesai;
    }
    return (a.periodeMulai ?? "9999-12-31").localeCompare(b.periodeMulai ?? "9999-12-31");
  });
}

export interface PromoUntukKelayakan {
  nama: string;
  deskripsi: string;
  catatanPublik: string | null;
}

export function ambilSegmenPromo(promo: PromoUntukKelayakan): "calon" | "lama" | "umum" {
  const teks = `${promo.nama} ${promo.deskripsi} ${promo.catatanPublik ?? ""}`.toLowerCase();
  if (
    /sudah berlangganan|pelanggan lama|pelanggan eksisting|khusus pelanggan yang sudah/.test(teks)
  ) {
    return "lama";
  }
  if (/calon pelanggan|pelanggan baru/.test(teks)) {
    return "calon";
  }
  return "umum";
}

export function bersihkanPpnRingkasanPromo(teks: string): string {
  const persen = String.raw`(?:\s*(?:sebesar\s+)?\(?\d+(?:[.,]\d+)?\s*(?:%|persen\b)\)?)?`;
  const awalan = String.raw`(?:(?:(?:belum|sudah|tidak|tanpa|bebas)\s+)?(?:termasuk|kena|terkena|dikenakan|dikenai)|belum|sudah|tidak|tanpa|bebas(?:\s+dari)?|di\s+(?:luar|dalam)|incl\.?|including|inclusive|excl\.?|excluding|exclusive|ex\.?|\+)`;
  const akhiran = String.raw`(?:\s+(?:(?:belum|sudah|tidak)\s+termasuk|(?:tidak\s+)?(?:dikenakan|dikenai|kena|terkena)))?`;
  const inti = String.raw`(?:(?:sebesar\s+)?\d+(?:[.,]\d+)?\s*(?:%|persen\b)\s*)?PPN(?:-nya)?${persen}${akhiran}${persen}`;
  const frasaPpn = new RegExp(
    String.raw`\s*,?\s*(?:(?:${awalan}\s*)?\(\s*(?:${awalan}\s*)?${inti}\s*\)|(?:${awalan}\s*)?${inti})`,
    "gi"
  );
  const persenSesudahKurung = new RegExp(
    String.raw`((?:${awalan}\s*)?${inti})(\s*\)+)\s*(?:sebesar\s+)?\(?\d+(?:[.,]\d+)?\s*(?:%|persen\b)\)?`,
    "gi"
  );
  return teks
    .replace(/\(\s*(PPN(?:-nya)?|\d+(?:[.,]\d+)?\s*(?:%|persen))\s*\)/gi, "$1")
    .replace(persenSesudahKurung, "$1$2")
    .replace(frasaPpn, "")
    .replace(/\(\s*[,.;:]?\s*\)/g, "")
    .replace(/\s+([.,;:])/g, "$1")
    .replace(/,\s*([.)])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .replace(/^[,.;:\s]+/, "")
    .trim();
}

export function buatBarisKelayakanPromo(
  promo: PromoUntukKelayakan,
  varian: "ringkas" | "detail" = "ringkas"
): string {
  const teks = `${promo.deskripsi} ${promo.catatanPublik ?? ""}`;
  const bagian: string[] = [];
  const segmen = ambilSegmenPromo(promo);
  if (segmen === "calon") {
    bagian.push("Untuk calon pelanggan");
  } else if (segmen === "lama") {
    bagian.push("Untuk pelanggan yang sudah berlangganan");
  }
  const tierBoost = [
    ...teks.matchAll(
      /\b(Neo|Velo|Nexus|Prime|Wonder|Ultra|MyGamer)\s+(\d+(?:[.,]\d+)?)\s*(Mbps|Gbps)?\s+(dengan upgrade hingga|upgrade hingga|hingga|menjadi|ke)\s+(\d+(?:[.,]\d+)?)\s*(Mbps|Gbps)(?:\s+selama promo)?(?:\s+(\d+)\s+bulan)?/gi
    ),
  ].filter(
    (tier, indeks, semua) =>
      semua.findIndex(
        (lain) => lain[1] === tier[1] && lain[2] === tier[2] && lain[5] === tier[5]
      ) === indeks
  );
  const mulaiPaket = teks.match(/mulai paket\s+([A-Za-z]+(?:\s?\d+\s*Mbps)?)/i);
  if (mulaiPaket && !tierBoost.some((tier) => tier[1] === mulaiPaket[1].split(" ")[0])) {
    bagian.push(`mulai paket ${mulaiPaket[1].trim()}`);
  } else if (/paket air|myrepublic air/i.test(`${promo.nama} ${teks}`)) {
    bagian.push("untuk paket MyRepublic Air");
  } else if (/untuk paket fiber/i.test(teks)) {
    bagian.push("untuk paket Fiber");
  }
  if (tierBoost.length > 0) {
    bagian.push(
      `boost ${tierBoost
        .map(
          (tier) =>
            `${tier[1]} ${tier[2]}${tier[3] ? ` ${tier[3]}` : ""} ${/hingga/i.test(tier[4]) ? "hingga" : "ke"} ${tier[5]} ${tier[6]}${tier[7] ? ` selama ${tier[7]} bulan` : ""}`
        )
        .join(", ")}`
    );
  } else {
    const boostHingga = teks.match(/(?:kecepatan(?: internet)?|internet) hingga\s+(\d+)\s*Mbps/i);
    if (boostHingga && mulaiPaket) {
      bagian.push(`boost hingga ${boostHingga[1]} Mbps dari paket dasar ${mulaiPaket[1].trim()}`);
    } else if (boostHingga) {
      bagian.push(`kecepatan hingga ${boostHingga[1]} Mbps`);
    }
  }
  const cicilanModem = teks.match(
    /(\d+) kali pembayaran pertama, bayar cicilan modem (Rp[\d.]*\d)[^.]*tanpa biaya layanan internet/i
  );
  if (cicilanModem) {
    bagian.push(
      `${cicilanModem[1]} kali pembayaran pertama hanya cicilan modem ${cicilanModem[2]} per periode tanpa biaya layanan internet${/modem menjadi milik pelanggan/i.test(teks) ? ", lalu modem menjadi milik pelanggan" : ""}`
    );
  }
  const tepatWaktu = teks.match(
    /gratis tagihan bulan ke-(\d+) bila membayar tepat waktu (\d+) bulan berturut-turut/i
  );
  if (tepatWaktu) {
    bagian.push(
      `gratis tagihan bulan ke-${tepatWaktu[1]} bila membayar tepat waktu ${tepatWaktu[2]} bulan berturut-turut${/tidak terkena suspend/i.test(teks) ? " dan tidak terkena suspend" : ""}`
    );
  }
  if (/pembayaran di muka/i.test(teks)) {
    bagian.push("dengan pembayaran di muka");
  }
  const cakupan = teks.match(/hanya mencakup biaya internet di luar add-on([^.]*)/i);
  if (cakupan) {
    bagian.push(`hanya mencakup biaya internet, di luar add-on${cakupan[1].trimEnd()}`);
  }
  const gratisInstalasi = teks.match(/gratis instalasi (Rp[\d.]*\d)/i);
  if (gratisInstalasi) {
    bagian.push(`gratis instalasi ${gratisInstalasi[1]}`);
  }
  const tematik = teks.match(
    /promo tematik (\d+) bulan tambah (Rp[\d.]*\d) di tagihan bulan pertama/i
  );
  if (tematik) {
    bagian.push(`Promo Tematik ${tematik[1]} bulan tambah ${tematik[2]} di tagihan bulan pertama`);
  }
  const sewaStb = teks.match(
    /tetap membayar sewa STB (Rp[\d.]*\d)\/bulan belum termasuk PPN( \d+%)? pada bulan ke-(\d+)/i
  );
  if (sewaStb) {
    bagian.push(
      `Combo TV tetap membayar sewa STB ${sewaStb[1]}/bulan${varian === "detail" ? ` belum termasuk PPN${sewaStb[2] ?? ""}` : ""} pada bulan ke-${sewaStb[3]}`
    );
  }
  if (/tidak dapat digabungkan/i.test(teks)) {
    const kecuali = teks.match(/kecuali (?:ada )?ketentuan khusus(?: dari perusahaan)?/i);
    bagian.push(
      `tidak dapat digabungkan dengan promo atau diskon lain${kecuali ? ", kecuali ada ketentuan khusus dari perusahaan" : ""}`
    );
  }
  const gratisLayanan = teks.match(/gratis ([A-Za-z][A-Za-z0-9+ ]*?)(?: untuk|\.|,)/i);
  if (gratisLayanan && !/speed|instalasi|tagihan|internet/i.test(gratisLayanan[1])) {
    bagian.push(`gratis ${gratisLayanan[1].trim()}`);
  }
  const semuaHargaBulanan = [...teks.matchAll(/Rp[\d.]*\d\s*(?:per bulan|\/bulan)/gi)];
  const hargaBulanan =
    semuaHargaBulanan.length === 1 && !cicilanModem
      ? teks.match(/(Rp[\d.]*\d)\s*(?:per bulan|\/bulan)([^.]*)/i)
      : null;
  if (hargaBulanan && !bagian.some((item) => item.includes(hargaBulanan[1]))) {
    const ppn = hargaBulanan[2].match(/belum termasuk PPN\s*(\d+%)/i);
    bagian.push(
      `harga ${hargaBulanan[1]} per bulan${ppn && varian === "detail" ? ` belum termasuk PPN ${ppn[1]}` : ""}`
    );
  } else if (
    varian === "detail" &&
    /belum termasuk PPN/i.test(teks) &&
    !bagian.some((item) => /PPN/i.test(item))
  ) {
    const ppn = teks.match(/belum termasuk PPN\s*(\d+%)/i);
    bagian.push(
      cicilanModem
        ? `cicilan modem belum termasuk PPN${ppn ? ` ${ppn[1]}` : ""}`
        : `harga belum termasuk PPN${ppn ? ` ${ppn[1]}` : ""}`
    );
  }
  if (!/tidak dapat digabungkan|dapat digabungkan/i.test(teks)) {
    bagian.push("ketentuan penggabungan dengan promo lain belum tercantum");
  }
  if (/tidak berlaku (?:promo )?gratis speed upgrade/i.test(teks)) {
    bagian.push("tidak berlaku bersama promo gratis speed upgrade bulanan");
  }
  const ringkasan = bagian.join(", ");
  const syaratTertinggal =
    [...teks.matchAll(/selama (\d+) bulan/gi)].some(
      (durasi) => !ringkasan.includes(`selama ${durasi[1]} bulan`)
    ) ||
    [...teks.matchAll(/(Rp[\d.]*\d)(?:\/(?:\d+ )?bulan| per bulan| per periode)/gi)].some(
      (harga) => !ringkasan.includes(harga[1])
    ) ||
    [...teks.matchAll(/bulan ke-(\d+)/gi)].some(
      (bulan) => !ringkasan.includes(`bulan ke-${bulan[1]}`)
    ) ||
    /pembayaran ke-\d+ normal|setelah \d+ kali/i.test(teks);
  if (bagian.length === 0) {
    return "Syarat lengkap dikonfirmasi Sales.";
  }
  const ringkasanTampil = varian === "ringkas" ? bersihkanPpnRingkasanPromo(ringkasan) : ringkasan;
  if (!ringkasanTampil) {
    return "Syarat lengkap dikonfirmasi Sales.";
  }
  const kalimat = `${ringkasanTampil.charAt(0).toUpperCase()}${ringkasanTampil.slice(1)}.`;
  return syaratTertinggal ? `${kalimat} Syarat lengkap dikonfirmasi Sales.` : kalimat;
}

export function hitungSisaHariPromo(
  periodeSelesai: string | null,
  hariIniJakarta: string
): number | null {
  const selesai = parseTanggalIso(periodeSelesai);
  const hariIni = parseTanggalIso(hariIniJakarta);
  if (!selesai || !hariIni) {
    return null;
  }
  const selisih =
    (Date.UTC(selesai[0], selesai[1] - 1, selesai[2]) -
      Date.UTC(hariIni[0], hariIni[1] - 1, hariIni[2])) /
    86400000;
  return selisih >= 0 ? selisih : null;
}

export function formatSisaHariPromo(
  periodeSelesai: string | null,
  hariIniJakarta: string
): string | null {
  const sisa = hitungSisaHariPromo(periodeSelesai, hariIniJakarta);
  if (sisa === null) {
    return null;
  }
  if (sisa === 0) {
    return "Berakhir hari ini";
  }
  return `Sisa ${sisa} hari`;
}

const URUTAN_SEGMEN_PROMO = { calon: 0, umum: 1, lama: 2 } as const;

export function urutkanPromoCalonDulu<T extends PromoUntukKelayakan>(daftarPromo: T[]): T[] {
  return [...daftarPromo].sort(
    (a, b) => URUTAN_SEGMEN_PROMO[ambilSegmenPromo(a)] - URUTAN_SEGMEN_PROMO[ambilSegmenPromo(b)]
  );
}
