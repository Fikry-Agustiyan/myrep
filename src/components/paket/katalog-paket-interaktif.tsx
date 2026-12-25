"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import {
  LABEL_KATEGORI_PAKET,
  bandingkanPaketKatalog,
  buatPetaNamaAddon,
  formatNamaAddonDariSlug,
  formatNamaPaketLengkap,
  hitungRingkasanAddonDanTagihan,
  type AddonOttPublik,
  type AddonPerangkatPublik,
  type KategoriPaket,
  type PaketPublik,
} from "@/lib/katalog/tipe-katalog";
import {
  formatKecepatan,
  formatRupiah,
  hitungDiskonPersen,
  hitungHargaDasar,
  hitungHargaDenganPpn,
} from "@/lib/validasi/harga-dan-ppn";
import { rekomendasiPaketKuis, type AktivitasKuis } from "@/lib/validasi/kuis-paket";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import styles from "./katalog-paket-interaktif.module.css";
import { CtaWa } from "@/components/whatsapp/cta-wa";

export interface PropsKatalogPaketInteraktif {
  daftarPaket: PaketPublik[];
  daftarAddonPerangkat: AddonPerangkatPublik[];
  daftarAddonOtt: AddonOttPublik[];
  nomorWaSales: string | null;
  kategoriAwal?: string;
  subTabAwal?: string;
  sortAwal?: string;
  qAwal?: string;
  paketEstimatorAwal?: string;
  segmenAwal?: string;
  halamanAwal?: string;
  kecepatanAwal?: string;
}

type FilterKategori = "semua" | KategoriPaket;
type OpsiSort = "utama" | "termurah" | "termahal" | "tercepat";
type FilterSegmen = "semua" | "residensial" | "apartemen";
type FilterKecepatan = "semua" | "50" | "100" | "250" | "500";

const DAFTAR_TAB_KATEGORI: ReadonlyArray<{
  nilai: FilterKategori;
  label: string;
  segmen: "Residensial" | "Business" | null;
}> = [
  { nilai: "semua", label: "Semua Rumah", segmen: "Residensial" },
  { nilai: "internet_only", label: "Internet Only", segmen: "Residensial" },
  { nilai: "internet_streaming", label: "Internet + Streaming", segmen: "Residensial" },
  { nilai: "internet_tv", label: "Internet + TV", segmen: "Residensial" },
  { nilai: "mygamer", label: "MyGamer", segmen: "Residensial" },
  { nilai: "myrepublic_air", label: "MyRepublic Air", segmen: "Residensial" },
  { nilai: "business", label: "Business", segmen: "Business" },
];

const DAFTAR_SUB_TAB_STREAMING = [
  "Semua Streaming",
  "Star Movie",
  "Planet Movie",
  "Rocket Sports",
  "Galaxy Ultimate",
] as const;

type SubTabStreaming = (typeof DAFTAR_SUB_TAB_STREAMING)[number];

const SUB_TAB_KONKRET = ["Star Movie", "Planet Movie", "Rocket Sports", "Galaxy Ultimate"] as const;

const OPSI_PERANGKAT_KUIS = [
  { label: "1–5 perangkat", nilai: 5, keterangan: "Cocok untuk hunian kecil atau kos" },
  { label: "6–10 perangkat", nilai: 10, keterangan: "Ideal untuk keluarga kecil" },
  { label: "11–15 perangkat", nilai: 15, keterangan: "Banyak gawai dan smart TV aktif" },
  { label: "16+ perangkat", nilai: 20, keterangan: "Rumah besar atau kerja tim intensif" },
] as const;

const OPSI_AKTIVITAS_KUIS: ReadonlyArray<{
  nilai: AktivitasKuis;
  label: string;
  keterangan: string;
}> = [
  { nilai: "wfh", label: "WFH & Meeting", keterangan: "Video call stabil dan unggah cepat" },
  { nilai: "streaming", label: "Streaming OTT", keterangan: "Film, drama, olahraga, dan TV" },
  { nilai: "gaming", label: "Gaming", keterangan: "Latensi rendah dan IP Public Static" },
  { nilai: "keluarga", label: "Keluarga", keterangan: "Dipakai ramai-ramai seisi rumah" },
];

const OPSI_ANGGARAN_KUIS = [
  {
    label: "Maks. Rp50.000",
    nilai: 50000,
    keterangan: "Sebelum PPN 11% per bulan / 30 hari (Air)",
  },
  {
    label: "Maks. Rp250.000",
    nilai: 250000,
    keterangan: "Sebelum PPN 11% per bulan / 30 hari (Air)",
  },
  {
    label: "Maks. Rp400.000",
    nilai: 400000,
    keterangan: "Sebelum PPN 11% per bulan / 30 hari (Air)",
  },
  {
    label: "Maks. Rp650.000",
    nilai: 650000,
    keterangan: "Sebelum PPN 11% per bulan / 30 hari (Air)",
  },
  {
    label: "Maks. Rp1.500.000",
    nilai: 1500000,
    keterangan: "Sebelum PPN 11% per bulan / 30 hari (Air)",
  },
] as const;

const KATEGORI_VALID = new Set<string>([
  "internet_only",
  "internet_streaming",
  "internet_tv",
  "mygamer",
  "myrepublic_air",
  "business",
]);

const KECEPATAN_VALID = new Set<string>(["50", "100", "250", "500"]);

function normalisasiKategoriAwal(
  kategoriAwal: string | undefined,
  segmenAwal: string | undefined,
  daftarPaket: readonly PaketPublik[],
  paketEstimatorAwal?: string
): FilterKategori {
  if (
    kategoriAwal &&
    KATEGORI_VALID.has(kategoriAwal) &&
    !(kategoriAwal === "business" && (segmenAwal === "residensial" || segmenAwal === "apartemen"))
  ) {
    return kategoriAwal as KategoriPaket;
  }
  if (segmenAwal === "bisnis" || segmenAwal === "business") {
    return "business";
  }
  if (segmenAwal !== "residensial" && segmenAwal !== "apartemen" && paketEstimatorAwal) {
    const paketEstimator = daftarPaket.find((item) => item.slug === paketEstimatorAwal);
    if (paketEstimator?.kategori === "business") {
      return "business";
    }
  }
  return "semua";
}

function normalisasiSubTabAwal(subTabAwal?: string): SubTabStreaming {
  if (!subTabAwal) {
    return "Semua Streaming";
  }
  const cocok = DAFTAR_SUB_TAB_STREAMING.find(
    (item) => item.toLowerCase() === subTabAwal.trim().toLowerCase()
  );
  return cocok ?? "Semua Streaming";
}

function normalisasiSortAwal(sortAwal?: string): OpsiSort {
  if (sortAwal === "termurah" || sortAwal === "termahal" || sortAwal === "tercepat") {
    return sortAwal;
  }
  return "utama";
}

function normalisasiSegmenAwal(segmenAwal?: string, kategoriAwal?: string): FilterSegmen {
  if (segmenAwal === "residensial" || segmenAwal === "apartemen") {
    return segmenAwal;
  }
  if (kategoriAwal && KATEGORI_VALID.has(kategoriAwal)) {
    return "semua";
  }
  return "semua";
}

function normalisasiKecepatanAwal(kecepatanAwal?: string): FilterKecepatan {
  const bersih = kecepatanAwal?.trim();
  if (bersih && KECEPATAN_VALID.has(bersih)) {
    return bersih as FilterKecepatan;
  }
  return "semua";
}

function buatTandaFilter(
  kategori: FilterKategori,
  subTab: SubTabStreaming,
  sort: OpsiSort,
  pencarian: string,
  segmen: FilterSegmen,
  kecepatan: FilterKecepatan
): string {
  return [kategori, subTab, sort, pencarian, segmen, kecepatan].join("|");
}

function pilihPaketEstimatorDefault(
  daftarPaket: readonly PaketPublik[],
  paketEstimatorAwal?: string
): string {
  if (paketEstimatorAwal) {
    const cocok = daftarPaket.find((item) => item.slug === paketEstimatorAwal);
    if (cocok) {
      return cocok.slug;
    }
  }
  const rumahPertama = daftarPaket.find(
    (item) => item.kategori !== "business" && item.hargaBulananIdr !== null && !item.sumberSekunder
  );
  if (rumahPertama) {
    return rumahPertama.slug;
  }
  const standarPertama = daftarPaket.find(
    (item) => item.hargaBulananIdr !== null && !item.sumberSekunder
  );
  if (standarPertama) {
    return standarPertama.slug;
  }
  return (
    daftarPaket.find((item) => item.kategori !== "business")?.slug ?? daftarPaket[0]?.slug ?? ""
  );
}

function normalisasiTokenOtt(teks: string): string {
  return teks
    .toLowerCase()
    .replace("v+", "vision+")
    .replace("bstation / bilibili", "bilibili")
    .replace(/[^a-z0-9+]+/g, "");
}

function ambilIndikatorOttSubTab(
  daftarPaket: readonly PaketPublik[],
  subTab: string,
  petaNamaAddon: Record<string, string>
): string[] {
  const paketSubTab = daftarPaket.filter(
    (item) => item.kategori === "internet_streaming" && item.subTab === subTab
  );
  const hasil: string[] = [];
  const tokenTerlihat = new Set<string>();

  const tambahLabel = (label: string) => {
    const token = normalisasiTokenOtt(label);
    if (!token || tokenTerlihat.has(token)) {
      return;
    }
    tokenTerlihat.add(token);
    hasil.push(label);
  };

  for (const paket of paketSubTab) {
    for (const slug of paket.addonGratis) {
      tambahLabel(formatNamaAddonDariSlug(slug, petaNamaAddon));
    }
  }

  for (const paket of paketSubTab) {
    for (const benefit of paket.benefit) {
      if (benefit.toUpperCase().startsWith("FREE ")) {
        tambahLabel(benefit.replace(/^FREE\s+/i, "").trim());
      }
    }
  }

  return hasil;
}

function ambilHargaUntukSort(paket: PaketPublik): number | null {
  if (paket.hargaBulananIdr === null) {
    return null;
  }
  return hitungHargaDenganPpn(paket.hargaBulananIdr, paket.hargaTermasukPpn);
}

interface ItemAddonCheckbox {
  id: string;
  slug: string;
  nama: string;
  hargaBulananIdr: number;
  hargaCoretIdr: number | null;
  hargaTermasukPpn: boolean;
}

interface PropsGrupCheckboxAddon {
  judul: string;
  daftarAddon: ReadonlyArray<ItemAddonCheckbox>;
  setAddonGratisPaket: ReadonlySet<string>;
  setAddonGratisTerdeteksi: ReadonlySet<string>;
  petaDurasiAddonGratis: ReadonlyMap<string, string>;
  setAddonDipilihManual: ReadonlySet<string>;
  onToggleAddon: (slug: string) => void;
}

function GrupCheckboxAddon({
  judul,
  daftarAddon,
  setAddonGratisPaket,
  setAddonGratisTerdeteksi,
  petaDurasiAddonGratis,
  setAddonDipilihManual,
  onToggleAddon,
}: PropsGrupCheckboxAddon) {
  return (
    <div className={styles["grup-addon"]}>
      <h3 className={styles["judul-grup-addon"]}>{judul}</h3>
      <div className={styles["daftar-addon-checkbox"]}>
        {daftarAddon.map((addon) => {
          const termasukGratis =
            setAddonGratisPaket.has(addon.slug) || setAddonGratisTerdeteksi.has(addon.slug);
          const tercentang = termasukGratis || setAddonDipilihManual.has(addon.slug);
          const hargaCoretTampil = addon.slug === "myplay" ? null : addon.hargaCoretIdr;
          const diskon = hitungDiskonPersen(addon.hargaBulananIdr, hargaCoretTampil);
          const totalAddon = hitungHargaDenganPpn(addon.hargaBulananIdr, addon.hargaTermasukPpn);
          const totalCoretAddon =
            hargaCoretTampil !== null
              ? hitungHargaDenganPpn(hargaCoretTampil, addon.hargaTermasukPpn)
              : null;

          return (
            <label
              key={addon.id}
              className={`${styles["item-checkbox-addon"]} ${
                termasukGratis
                  ? styles["item-checkbox-addon-gratis"]
                  : tercentang
                    ? styles["item-checkbox-addon-terpilih"]
                    : ""
              }`}
            >
              <input
                type="checkbox"
                checked={tercentang}
                disabled={termasukGratis}
                onChange={() => onToggleAddon(addon.slug)}
                className={styles["input-checkbox"]}
              />
              <div className={styles["info-addon"]}>
                <div className={styles["baris-atas-addon"]}>
                  <span className={styles["nama-addon"]}>{addon.nama}</span>
                  <span className={styles["harga-addon"]}>
                    {termasukGratis ? (
                      "Rp0"
                    ) : (
                      <>
                        {totalCoretAddon !== null ? (
                          <span className={styles["harga-coret"]}>
                            {formatRupiah(totalCoretAddon)}
                          </span>
                        ) : null}
                        {formatRupiah(totalAddon)}/bulan
                      </>
                    )}
                  </span>
                </div>
                {!termasukGratis ? (
                  <span className={styles["rincian-addon"]}>
                    {addon.hargaTermasukPpn
                      ? "Total termasuk PPN 11%"
                      : `Harga dasar ${formatRupiah(addon.hargaBulananIdr)} + PPN 11% (${formatRupiah(totalAddon - addon.hargaBulananIdr)})`}
                  </span>
                ) : null}
                {termasukGratis || diskon !== null ? (
                  <div className={styles["baris-badge-addon"]}>
                    {termasukGratis ? (
                      <span className={styles["badge-gratis-paket"]}>
                        {petaDurasiAddonGratis.has(addon.slug)
                          ? `Gratis ${petaDurasiAddonGratis.get(addon.slug)}`
                          : "Gratis (termasuk paket)"}
                      </span>
                    ) : null}
                    {!termasukGratis && diskon !== null ? (
                      <span className={styles["badge-diskon"]}>Hemat {diskon}%</span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}

export function KatalogPaketInteraktif({
  daftarPaket,
  daftarAddonPerangkat,
  daftarAddonOtt,
  nomorWaSales,
  kategoriAwal,
  subTabAwal,
  sortAwal,
  qAwal = "",
  paketEstimatorAwal,
  segmenAwal,
  kecepatanAwal,
  halamanAwal,
}: PropsKatalogPaketInteraktif) {
  const kategoriAwalTernormalisasi = normalisasiKategoriAwal(
    kategoriAwal,
    segmenAwal,
    daftarPaket,
    paketEstimatorAwal
  );
  const subTabAwalTernormalisasi = normalisasiSubTabAwal(subTabAwal);
  const sortAwalTernormalisasi = normalisasiSortAwal(sortAwal);
  const segmenAwalTernormalisasi = normalisasiSegmenAwal(segmenAwal, kategoriAwal);
  const kecepatanAwalTernormalisasi = normalisasiKecepatanAwal(kecepatanAwal);
  const [kategoriAktif, setKategoriAktif] = useState<FilterKategori>(kategoriAwalTernormalisasi);
  const [subTabAktif, setSubTabAktif] = useState<SubTabStreaming>(subTabAwalTernormalisasi);
  const [sortAktif, setSortAktif] = useState<OpsiSort>(sortAwalTernormalisasi);
  const [pencarian, setPencarian] = useState<string>(qAwal);
  const [segmenFilter, setSegmenFilter] = useState<FilterSegmen>(segmenAwalTernormalisasi);
  const [kecepatanFilter, setKecepatanFilter] = useState<FilterKecepatan>(
    kecepatanAwalTernormalisasi
  );
  const [langkahKuis, setLangkahKuis] = useState<1 | 2 | 3>(1);
  const [jumlahPerangkatKuis, setJumlahPerangkatKuis] = useState<number | null>(null);
  const [aktivitasKuis, setAktivitasKuis] = useState<AktivitasKuis | null>(null);
  const [anggaranKuis, setAnggaranKuis] = useState<number | null>(null);
  const [kuisSelesai, setKuisSelesai] = useState<boolean>(false);
  const [kuisTerbuka, setKuisTerbuka] = useState<boolean>(false);
  const judulLangkahKuisRef = useRef<HTMLHeadingElement | null>(null);
  const judulEstimatorRef = useRef<HTMLHeadingElement | null>(null);
  const hasilFilterKatalogRef = useRef<HTMLParagraphElement | null>(null);
  const pindahFokusKuisRef = useRef(false);
  const halamanAwalAngka = Number.parseInt(halamanAwal ?? "", 10);
  const [halamanKatalog, setHalamanKatalog] = useState<{ tanda: string; halaman: number }>({
    tanda: buatTandaFilter(
      kategoriAwalTernormalisasi,
      subTabAwalTernormalisasi,
      sortAwalTernormalisasi,
      qAwal,
      segmenAwalTernormalisasi,
      kecepatanAwalTernormalisasi
    ),
    halaman: Number.isFinite(halamanAwalAngka) && halamanAwalAngka > 1 ? halamanAwalAngka : 1,
  });

  const [paketEstimatorSlug, setPaketEstimatorSlug] = useState<string>(() =>
    pilihPaketEstimatorDefault(daftarPaket, paketEstimatorAwal)
  );
  const [addonDipilihSlugs, setAddonDipilihSlugs] = useState<string[]>([]);

  const petaNamaAddon = useMemo(
    () => buatPetaNamaAddon(daftarAddonPerangkat, daftarAddonOtt),
    [daftarAddonPerangkat, daftarAddonOtt]
  );

  const petaIndikatorStreaming = useMemo(() => {
    const hasil: Record<string, string[]> = {};
    for (const subTab of SUB_TAB_KONKRET) {
      hasil[subTab] = ambilIndikatorOttSubTab(daftarPaket, subTab, petaNamaAddon);
    }
    return hasil;
  }, [daftarPaket, petaNamaAddon]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (kategoriAktif !== "semua") {
      params.set("kategori", kategoriAktif);
    } else {
      params.delete("kategori");
    }

    if (kategoriAktif === "internet_streaming" && subTabAktif !== "Semua Streaming") {
      params.set("subtab", subTabAktif);
    } else {
      params.delete("subtab");
      params.delete("subTab");
    }

    if (sortAktif !== "utama") {
      params.set("sort", sortAktif);
    } else {
      params.delete("sort");
    }

    if (kecepatanFilter !== "semua") {
      params.set("kecepatan", kecepatanFilter);
    } else {
      params.delete("kecepatan");
    }

    params.delete("ppn");

    const qBersih = pencarian.trim();
    if (qBersih) {
      params.set("q", qBersih);
    } else {
      params.delete("q");
    }

    if (segmenFilter === "semua") {
      params.delete("segmen");
    } else {
      params.set("segmen", segmenFilter);
    }

    const queryBaru = params.toString();
    const urlBaru = `${window.location.pathname}${queryBaru ? `?${queryBaru}` : ""}${window.location.hash}`;
    const urlSekarang = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (urlBaru !== urlSekarang) {
      window.history.replaceState(null, "", urlBaru);
    }
  }, [kategoriAktif, subTabAktif, sortAktif, kecepatanFilter, pencarian, segmenFilter]);

  useEffect(() => {
    function tanganiPopstate() {
      const params = new URLSearchParams(window.location.search);
      const kategori = normalisasiKategoriAwal(
        params.get("kategori") ?? undefined,
        params.get("segmen") ?? undefined,
        daftarPaket,
        paketEstimatorAwal
      );
      const subTab = normalisasiSubTabAwal(
        params.get("subtab") ?? params.get("subTab") ?? undefined
      );
      const sort = normalisasiSortAwal(params.get("sort") ?? undefined);
      const pencarianBaru = params.get("q") ?? "";
      const segmen = normalisasiSegmenAwal(
        params.get("segmen") ?? undefined,
        params.get("kategori") ?? undefined
      );
      const kecepatan = normalisasiKecepatanAwal(params.get("kecepatan") ?? undefined);
      const halaman = Number.parseInt(params.get("halaman") ?? "", 10);
      setKategoriAktif(kategori);
      setSubTabAktif(subTab);
      setSortAktif(sort);
      setPencarian(pencarianBaru);
      setSegmenFilter(segmen);
      setKecepatanFilter(kecepatan);
      setHalamanKatalog({
        tanda: buatTandaFilter(kategori, subTab, sort, pencarianBaru, segmen, kecepatan),
        halaman: Number.isFinite(halaman) && halaman > 1 ? halaman : 1,
      });
    }
    window.addEventListener("popstate", tanganiPopstate);
    return () => window.removeEventListener("popstate", tanganiPopstate);
  }, [daftarPaket, paketEstimatorAwal]);

  const paketTersaring = useMemo(() => {
    const kueriKecil = pencarian.trim().toLowerCase();
    const batasKecepatanMin = kecepatanFilter === "semua" ? 0 : Number(kecepatanFilter);

    const tersaring = daftarPaket.filter((paket) => {
      if (kategoriAktif === "semua" && paket.kategori === "business") {
        return false;
      }

      if (segmenFilter !== "semua" && paket.kategori === "business") {
        return false;
      }

      if (kategoriAktif !== "semua" && paket.kategori !== kategoriAktif) {
        return false;
      }

      if (
        kategoriAktif === "internet_streaming" &&
        subTabAktif !== "Semua Streaming" &&
        paket.subTab !== subTabAktif
      ) {
        return false;
      }

      if (batasKecepatanMin > 0 && paket.kecepatanMbps < batasKecepatanMin) {
        return false;
      }

      if (!kueriKecil) {
        return true;
      }

      const teksCari = [
        paket.nama,
        LABEL_KATEGORI_PAKET[paket.kategori],
        paket.subTab ?? "",
        formatKecepatan(paket.kecepatanMbps),
        ...paket.benefit,
      ]
        .join(" ")
        .toLowerCase();

      return teksCari.includes(kueriKecil);
    });

    if (sortAktif === "utama") {
      return [...tersaring].sort(bandingkanPaketKatalog);
    }

    const hasilUrut = [...tersaring];

    if (sortAktif === "termurah" || sortAktif === "termahal") {
      hasilUrut.sort((kiri, kanan) => {
        const hargaKiri = ambilHargaUntukSort(kiri);
        const hargaKanan = ambilHargaUntukSort(kanan);

        if (hargaKiri === null && hargaKanan === null) {
          return kiri.kecepatanMbps - kanan.kecepatanMbps;
        }
        if (hargaKiri === null) {
          return 1;
        }
        if (hargaKanan === null) {
          return -1;
        }
        if (hargaKiri !== hargaKanan) {
          return sortAktif === "termurah" ? hargaKiri - hargaKanan : hargaKanan - hargaKiri;
        }
        return sortAktif === "termurah"
          ? kiri.kecepatanMbps - kanan.kecepatanMbps
          : kanan.kecepatanMbps - kiri.kecepatanMbps;
      });
      return hasilUrut;
    }

    hasilUrut.sort((kiri, kanan) => {
      if (kanan.kecepatanMbps !== kiri.kecepatanMbps) {
        return kanan.kecepatanMbps - kiri.kecepatanMbps;
      }
      const hargaKiri = ambilHargaUntukSort(kiri) ?? Number.MAX_SAFE_INTEGER;
      const hargaKanan = ambilHargaUntukSort(kanan) ?? Number.MAX_SAFE_INTEGER;
      return hargaKiri - hargaKanan;
    });

    return hasilUrut;
  }, [
    daftarPaket,
    kategoriAktif,
    subTabAktif,
    kecepatanFilter,
    pencarian,
    segmenFilter,
    sortAktif,
  ]);

  const hasilKuis = useMemo(() => {
    if (
      !kuisSelesai ||
      jumlahPerangkatKuis === null ||
      aktivitasKuis === null ||
      anggaranKuis === null
    ) {
      return [];
    }

    return rekomendasiPaketKuis(daftarPaket, {
      jumlahPerangkat: jumlahPerangkatKuis,
      aktivitas: aktivitasKuis,
      anggaranMaksIdr: anggaranKuis,
    });
  }, [daftarPaket, kuisSelesai, jumlahPerangkatKuis, aktivitasKuis, anggaranKuis]);

  const daftarPaketEstimator = useMemo(
    () =>
      kategoriAktif === "business"
        ? daftarPaket.filter((item) => item.kategori === "business")
        : daftarPaket.filter((item) => item.kategori !== "business"),
    [daftarPaket, kategoriAktif]
  );

  const paketTerpilihEstimator = useMemo(() => {
    return (
      daftarPaketEstimator.find((item) => item.slug === paketEstimatorSlug) ??
      daftarPaketEstimator.find((item) => item.hargaBulananIdr !== null && !item.sumberSekunder) ??
      daftarPaketEstimator[0] ??
      null
    );
  }, [daftarPaketEstimator, paketEstimatorSlug]);

  const {
    hasilEstimasi,
    setAddonGratisPaket,
    setAddonGratisTerdeteksi,
    petaDurasiAddonGratis,
    setAddonDipilihManual,
    addonBerbayarSlugs: addonBerbayarUntukUrl,
  } = useMemo(
    () =>
      hitungRingkasanAddonDanTagihan(
        paketTerpilihEstimator,
        daftarAddonPerangkat,
        daftarAddonOtt,
        addonDipilihSlugs
      ),
    [paketTerpilihEstimator, daftarAddonPerangkat, daftarAddonOtt, addonDipilihSlugs]
  );

  function resetSemuaFilter() {
    hasilFilterKatalogRef.current?.focus({ preventScroll: true });
    setKategoriAktif("semua");
    setSubTabAktif("Semua Streaming");
    setSortAktif("utama");
    setKecepatanFilter("semua");
    setPencarian("");
    setSegmenFilter("semua");
  }

  function tanganiPilihDiEstimator(slug: string) {
    setPaketEstimatorSlug(slug);
    const paketDipilih = daftarPaket.find((item) => item.slug === slug);
    if (paketDipilih?.kategori === "business") {
      setKategoriAktif("business");
      setSegmenFilter("semua");
    } else if (paketDipilih && kategoriAktif === "business") {
      setKategoriAktif("semua");
    }
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    judulEstimatorRef.current?.focus({ preventScroll: true });
    document
      .getElementById("rincian-tagihan")
      ?.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
  }

  function tanganiToggleAddon(slug: string) {
    setAddonDipilihSlugs((sebelum) =>
      sebelum.includes(slug) ? sebelum.filter((item) => item !== slug) : [...sebelum, slug]
    );
  }

  useEffect(() => {
    if (kuisTerbuka && pindahFokusKuisRef.current) {
      pindahFokusKuisRef.current = false;
      judulLangkahKuisRef.current?.focus();
    }
  }, [kuisTerbuka, langkahKuis, kuisSelesai]);

  function ulangiKuis() {
    pindahFokusKuisRef.current = true;
    setJumlahPerangkatKuis(null);
    setAktivitasKuis(null);
    setAnggaranKuis(null);
    setKuisSelesai(false);
    setLangkahKuis(1);
  }

  function pindahLangkahKuis(langkah: 1 | 2 | 3) {
    if (
      (langkah === 2 && jumlahPerangkatKuis === null) ||
      (langkah === 3 && (jumlahPerangkatKuis === null || aktivitasKuis === null))
    ) {
      return;
    }
    if (!kuisSelesai && langkahKuis === langkah) {
      judulLangkahKuisRef.current?.focus();
      return;
    }
    pindahFokusKuisRef.current = true;
    setKuisSelesai(false);
    setLangkahKuis(langkah);
  }

  const labelPerangkatTerpilih =
    OPSI_PERANGKAT_KUIS.find((item) => item.nilai === jumlahPerangkatKuis)?.label ?? "";
  const labelAktivitasTerpilih =
    OPSI_AKTIVITAS_KUIS.find((item) => item.nilai === aktivitasKuis)?.label ?? "";
  const labelAnggaranTerpilih =
    OPSI_ANGGARAN_KUIS.find((item) => item.nilai === anggaranKuis)?.label ?? "";

  const pesanWaKuis = buatTautanWa(
    nomorWaSales,
    `Halo Sales MyRepublic, saya sudah mengisi kuis pemilihan paket (${labelPerangkatTerpilih}, aktivitas ${labelAktivitasTerpilih}, anggaran ${labelAnggaranTerpilih}) dan ingin konsultasi paket terbaik.`
  );

  const subTabIndikatorAktif =
    kategoriAktif === "internet_streaming"
      ? subTabAktif === "Semua Streaming"
        ? [...SUB_TAB_KONKRET]
        : [subTabAktif]
      : [];

  const chipAddonEstimator = [
    ...(hasilEstimasi?.addonBerbayar.map((addon) => ({
      slug: addon.slug,
      label: formatNamaAddonDariSlug(addon.slug, petaNamaAddon),
      keterangan: `${formatRupiah(
        hitungHargaDenganPpn(addon.hargaBulananIdr, addon.hargaTermasukPpn)
      )}/bulan termasuk PPN 11%`,
    })) ?? []),
    ...(hasilEstimasi?.slugAddonGratisTerdeteksi.map((slug) => ({
      slug,
      label: formatNamaAddonDariSlug(slug, petaNamaAddon),
      keterangan: petaDurasiAddonGratis.has(slug)
        ? `Gratis ${petaDurasiAddonGratis.get(slug)}`
        : "Gratis termasuk paket",
    })) ?? []),
  ];

  const tautanWaEstimator = (() => {
    if (!paketTerpilihEstimator) {
      return buatTautanWa(
        nomorWaSales,
        "Halo Sales MyRepublic, saya ingin bertanya tentang paket internet."
      );
    }
    const namaPaket = formatNamaPaketLengkap(paketTerpilihEstimator);
    const daftarAddonBerbayar = addonBerbayarUntukUrl
      .map((slug) => formatNamaAddonDariSlug(slug, petaNamaAddon))
      .join(", ");
    if (paketTerpilihEstimator.hargaBulananIdr === null || !hasilEstimasi) {
      return buatTautanWa(
        nomorWaSales,
        `Halo Sales MyRepublic, saya ingin menanyakan penawaran paket ${namaPaket}${daftarAddonBerbayar ? ` dengan add-on ${daftarAddonBerbayar}` : ""}.`
      );
    }
    const periodeTotal = hasilEstimasi.labelPeriode === "Total/30 hari" ? "/30 hari" : "/bulan";
    const pembuka = paketTerpilihEstimator.sumberSekunder
      ? "Halo Sales Business MyRepublic, saya ingin konfirmasi penawaran paket"
      : "Halo Sales MyRepublic, saya ingin berlangganan paket";
    return buatTautanWa(
      nomorWaSales,
      `${pembuka} ${namaPaket}${daftarAddonBerbayar ? ` dengan add-on ${daftarAddonBerbayar}` : " tanpa add-on berbayar"}. Total termasuk PPN 11%: ${formatRupiah(hasilEstimasi.total)}${periodeTotal} (subtotal sebelum PPN ${formatRupiah(hasilEstimasi.subtotal)} + PPN ${formatRupiah(hasilEstimasi.ppn)}).`
    );
  })();

  const layarDesktop = useSyncExternalStore(
    (beriTahu) => {
      if (typeof window.matchMedia !== "function") return () => {};
      const kueri = window.matchMedia("(min-width: 1024px)");
      kueri.addEventListener("change", beriTahu);
      return () => kueri.removeEventListener("change", beriTahu);
    },
    () =>
      typeof window.matchMedia === "function" && window.matchMedia("(min-width: 1024px)").matches,
    () => false
  );
  const PAKET_PER_HALAMAN = layarDesktop ? 12 : 6;
  const totalHalamanKatalog = Math.max(1, Math.ceil(paketTersaring.length / PAKET_PER_HALAMAN));
  const tandaFilterKatalog = buatTandaFilter(
    kategoriAktif,
    subTabAktif,
    sortAktif,
    pencarian,
    segmenFilter,
    kecepatanFilter
  );
  const halamanDasar = halamanKatalog.tanda === tandaFilterKatalog ? halamanKatalog.halaman : 1;
  const halamanAktif = Math.min(halamanDasar, totalHalamanKatalog);
  const layarDesktopSebelumnyaRef = useRef<boolean | null>(null);
  const keadaanHalamanRef = useRef({ halamanDasar, tandaFilterKatalog, jumlah: 0 });

  useEffect(() => {
    keadaanHalamanRef.current = {
      halamanDasar,
      tandaFilterKatalog,
      jumlah: paketTersaring.length,
    };
  });

  useEffect(() => {
    const layarSebelumnya = layarDesktopSebelumnyaRef.current;
    layarDesktopSebelumnyaRef.current = layarDesktop;
    if (layarSebelumnya === null || layarSebelumnya === layarDesktop) {
      return;
    }
    const perHalamanLama = layarSebelumnya ? 12 : 6;
    const perHalamanBaru = layarDesktop ? 12 : 6;
    const { halamanDasar: dasar, tandaFilterKatalog: tanda, jumlah } = keadaanHalamanRef.current;
    const totalLama = Math.max(1, Math.ceil(jumlah / perHalamanLama));
    const halamanLama = Math.min(dasar, totalLama);
    setHalamanKatalog({
      tanda,
      halaman: Math.floor(((halamanLama - 1) * perHalamanLama) / perHalamanBaru) + 1,
    });
  }, [layarDesktop]);

  function pindahHalaman(halaman: number) {
    if (halaman < 1 || halaman > totalHalamanKatalog) {
      return;
    }
    setHalamanKatalog({ tanda: tandaFilterKatalog, halaman });
    const params = new URLSearchParams(window.location.search);
    if (halaman > 1) {
      params.set("halaman", String(halaman));
    } else {
      params.delete("halaman");
    }
    const queryBaru = params.toString();
    window.history.pushState(
      null,
      "",
      `${window.location.pathname}${queryBaru ? `?${queryBaru}` : ""}${window.location.hash}`
    );
  }
  const paketHalamanIni = paketTersaring.slice(
    (halamanAktif - 1) * PAKET_PER_HALAMAN,
    halamanAktif * PAKET_PER_HALAMAN
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (halamanAktif > 1) {
      params.set("halaman", String(halamanAktif));
    } else {
      params.delete("halaman");
    }
    const queryBaru = params.toString();
    const urlBaru = `${window.location.pathname}${queryBaru ? `?${queryBaru}` : ""}${window.location.hash}`;
    const urlSekarang = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (urlBaru !== urlSekarang) {
      window.history.replaceState(null, "", urlBaru);
    }
  }, [halamanAktif]);

  const judulSegmenAktif =
    segmenFilter === "apartemen" ? "Paket Internet Apartemen" : "Paket Internet Residensial";

  return (
    <div className={styles["wadah-utama"]}>
      {segmenFilter !== "semua" ? (
        <div className={styles["banner-segmen"]} role="status">
          <div className={styles["info-banner-segmen"]}>
            <span className={styles["badge-segmen-aktif"]}>Segmen Aktif</span>
            <h2 className={styles["judul-banner-segmen"]}>{judulSegmenAktif}</h2>
            <p className={styles["deskripsi-banner-segmen"]}>
              {segmenFilter === "apartemen"
                ? "Paket residensial yang sama berlaku untuk hunian apartemen; ketersediaan jaringan di gedung Anda dikonfirmasi Sales (tidak termasuk paket Business)."
                : "Menampilkan pilihan paket fiber untuk hunian residensial (tidak termasuk paket Business)."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              hasilFilterKatalogRef.current?.focus({ preventScroll: true });
              setSegmenFilter("semua");
              setKategoriAktif("business");
            }}
            className={styles["tombol-kuis-sekunder"]}
          >
            Lihat Paket Business
          </button>
        </div>
      ) : null}

      <button
        type="button"
        aria-expanded={kuisTerbuka}
        aria-controls={kuisTerbuka ? "panel-kuis-paket" : undefined}
        onClick={() => {
          if (!kuisTerbuka) {
            pindahFokusKuisRef.current = true;
          }
          setKuisTerbuka((sebelum) => !sebelum);
        }}
        className={styles["tombol-buka-kuis"]}
      >
        {kuisTerbuka
          ? "Tutup Bantu Pilih Paket"
          : "Bantu Pilih Paket — Rekomendasi Cepat 3 Langkah"}
      </button>

      {kuisTerbuka ? (
        <section
          id="panel-kuis-paket"
          aria-labelledby="judul-kuis-paket"
          className={styles["panel-kuis"]}
        >
          <div className={styles["kepala-kuis"]}>
            <div className={styles["blok-judul-kuis"]}>
              <span className={styles["label-kuis"]}>Rekomendasi Cepat 3 Langkah</span>
              <h2 id="judul-kuis-paket" className={styles["judul-kuis"]}>
                Bantu Pilih Paket
              </h2>
              <p className={styles["subjudul-kuis"]}>
                Jawab 3 pertanyaan singkat untuk menemukan maksimal 3 paket yang paling sesuai.
              </p>
            </div>

            <nav aria-label="Langkah kuis pemilihan paket" className={styles["nav-langkah-kuis"]}>
              <button
                type="button"
                aria-current={!kuisSelesai && langkahKuis === 1 ? "step" : undefined}
                aria-controls="panel-langkah-kuis"
                onClick={() => pindahLangkahKuis(1)}
                className={`${styles["tab-langkah"]} ${
                  !kuisSelesai && langkahKuis === 1 ? styles["tab-langkah-aktif"] : ""
                }`}
              >
                1. Perangkat
              </button>
              <button
                type="button"
                aria-current={!kuisSelesai && langkahKuis === 2 ? "step" : undefined}
                aria-controls="panel-langkah-kuis"
                aria-disabled={jumlahPerangkatKuis === null || undefined}
                onClick={() => pindahLangkahKuis(2)}
                className={`${styles["tab-langkah"]} ${
                  !kuisSelesai && langkahKuis === 2 ? styles["tab-langkah-aktif"] : ""
                }`}
              >
                2. Aktivitas
              </button>
              <button
                type="button"
                aria-current={!kuisSelesai && langkahKuis === 3 ? "step" : undefined}
                aria-controls="panel-langkah-kuis"
                aria-disabled={jumlahPerangkatKuis === null || aktivitasKuis === null || undefined}
                onClick={() => pindahLangkahKuis(3)}
                className={`${styles["tab-langkah"]} ${
                  !kuisSelesai && langkahKuis === 3 ? styles["tab-langkah-aktif"] : ""
                }`}
              >
                3. Anggaran
              </button>
            </nav>
          </div>

          {!kuisSelesai ? (
            <div id="panel-langkah-kuis" className={styles["blok-pertanyaan-kuis"]}>
              {langkahKuis === 1 ? (
                <>
                  <h3
                    ref={judulLangkahKuisRef}
                    tabIndex={-1}
                    className={styles["judul-pertanyaan"]}
                  >
                    Langkah 1 dari 3: Berapa jumlah perangkat yang sering terhubung?
                  </h3>
                  <div className={styles["grid-opsi-kuis"]}>
                    {OPSI_PERANGKAT_KUIS.map((opsi) => (
                      <button
                        key={opsi.nilai}
                        type="button"
                        aria-pressed={jumlahPerangkatKuis === opsi.nilai}
                        onClick={() => {
                          pindahFokusKuisRef.current = true;
                          setJumlahPerangkatKuis(opsi.nilai);
                          setLangkahKuis(2);
                        }}
                        className={`${styles["opsi-kuis"]} ${
                          jumlahPerangkatKuis === opsi.nilai ? styles["opsi-kuis-aktif"] : ""
                        }`}
                      >
                        <span className={styles["judul-opsi"]}>{opsi.label}</span>
                        <span className={styles["subteks-opsi"]}>{opsi.keterangan}</span>
                      </button>
                    ))}
                  </div>
                </>
              ) : langkahKuis === 2 ? (
                <>
                  <h3
                    ref={judulLangkahKuisRef}
                    tabIndex={-1}
                    className={styles["judul-pertanyaan"]}
                  >
                    Langkah 2 dari 3: Apa aktivitas internet utama Anda?
                  </h3>
                  <div className={styles["grid-opsi-kuis"]}>
                    {OPSI_AKTIVITAS_KUIS.map((opsi) => (
                      <button
                        key={opsi.nilai}
                        type="button"
                        aria-pressed={aktivitasKuis === opsi.nilai}
                        onClick={() => {
                          pindahFokusKuisRef.current = true;
                          setAktivitasKuis(opsi.nilai);
                          setLangkahKuis(3);
                        }}
                        className={`${styles["opsi-kuis"]} ${
                          aktivitasKuis === opsi.nilai ? styles["opsi-kuis-aktif"] : ""
                        }`}
                      >
                        <span className={styles["judul-opsi"]}>{opsi.label}</span>
                        <span className={styles["subteks-opsi"]}>{opsi.keterangan}</span>
                      </button>
                    ))}
                  </div>
                  <div className={styles["baris-aksi-kuis"]}>
                    <button
                      type="button"
                      onClick={() => {
                        pindahFokusKuisRef.current = true;
                        setLangkahKuis(1);
                      }}
                      className={styles["tombol-kembali-kuis"]}
                    >
                      Kembali ke Langkah 1
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h3
                    ref={judulLangkahKuisRef}
                    tabIndex={-1}
                    className={styles["judul-pertanyaan"]}
                  >
                    Langkah 3 dari 3: Berapa anggaran maksimal sebelum PPN 11% (per bulan, atau per
                    30 hari untuk MyRepublic Air)?
                  </h3>
                  <div className={styles["grid-opsi-kuis"]}>
                    {OPSI_ANGGARAN_KUIS.map((opsi) => (
                      <button
                        key={opsi.nilai}
                        type="button"
                        aria-pressed={anggaranKuis === opsi.nilai}
                        onClick={() => {
                          pindahFokusKuisRef.current = true;
                          if (jumlahPerangkatKuis === null) {
                            setJumlahPerangkatKuis(5);
                          }
                          if (aktivitasKuis === null) {
                            setAktivitasKuis("streaming");
                          }
                          setAnggaranKuis(opsi.nilai);
                          setKuisSelesai(true);
                        }}
                        className={`${styles["opsi-kuis"]} ${
                          anggaranKuis === opsi.nilai ? styles["opsi-kuis-aktif"] : ""
                        }`}
                      >
                        <span className={styles["judul-opsi"]}>{opsi.label}</span>
                        <span className={styles["subteks-opsi"]}>{opsi.keterangan}</span>
                      </button>
                    ))}
                  </div>
                  <div className={styles["baris-aksi-kuis"]}>
                    <button
                      type="button"
                      onClick={() => {
                        pindahFokusKuisRef.current = true;
                        setLangkahKuis(2);
                      }}
                      className={styles["tombol-kembali-kuis"]}
                    >
                      Kembali ke Langkah 2
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div id="panel-langkah-kuis" className={styles["blok-pertanyaan-kuis"]}>
              <h3 ref={judulLangkahKuisRef} tabIndex={-1} className={styles["judul-pertanyaan"]}>
                Hasil Rekomendasi Paket
              </h3>
              <div className={styles["ringkasan-jawaban-kuis"]}>
                <span>
                  Pilihan Anda: <strong>{labelPerangkatTerpilih}</strong> ·{" "}
                  <strong>{labelAktivitasTerpilih}</strong> ·{" "}
                  <strong>{labelAnggaranTerpilih}</strong>
                </span>
                <button
                  type="button"
                  onClick={ulangiKuis}
                  className={styles["tombol-kembali-kuis"]}
                >
                  Ubah Jawaban Kuis
                </button>
              </div>

              {hasilKuis.length > 0 ? (
                <div className={styles["grid-hasil-kuis"]}>
                  {hasilKuis.map((item) => {
                    const akhiranPeriode =
                      item.paket.kategori === "myrepublic_air" ? "/30 hari" : "/bulan";
                    const hargaDasarKuis = item.paket.hargaBulananIdr;
                    return (
                      <article key={item.paket.id} className={styles["kartu-hasil-kuis"]}>
                        <h3 className={styles["nama-hasil-kuis"]}>
                          {formatNamaPaketLengkap(item.paket)}
                        </h3>
                        <span className={styles["kecepatan-hasil-kuis"]}>
                          {formatKecepatan(item.paket.kecepatanMbps)}
                        </span>
                        <p className={styles["alasan-hasil-kuis"]}>{item.alasan}</p>
                        <p className={styles["estimasi-hasil-kuis"]}>
                          Total termasuk PPN 11%: {formatRupiah(item.estimasiDenganPpnIdr)}
                          {akhiranPeriode}
                        </p>
                        {hargaDasarKuis !== null && !item.paket.hargaTermasukPpn ? (
                          <p className={styles["rincian-hasil-kuis"]}>
                            Harga dasar {formatRupiah(hargaDasarKuis)} + PPN 11% (
                            {formatRupiah(item.estimasiDenganPpnIdr - hargaDasarKuis)}) ={" "}
                            {formatRupiah(item.estimasiDenganPpnIdr)}
                            {akhiranPeriode}
                          </p>
                        ) : null}
                        <div className={styles["aksi-hasil-kuis"]}>
                          <CtaWa
                            href={buatTautanWa(
                              nomorWaSales,
                              `Halo Sales MyRepublic, saya ingin berlangganan paket ${formatNamaPaketLengkap(item.paket)} (total termasuk PPN 11%: ${formatRupiah(item.estimasiDenganPpnIdr)}${akhiranPeriode}).`
                            )}
                            className={styles["tombol-kuis-primary"]}
                          >
                            Langganan Sekarang
                          </CtaWa>
                          <button
                            type="button"
                            onClick={() => tanganiPilihDiEstimator(item.paket.slug)}
                            className={styles["tombol-kuis-sekunder"]}
                          >
                            Pilih di Rincian Tagihan
                          </button>
                          <Link
                            href={`/paket/${item.paket.slug}`}
                            className={styles["tombol-kuis-sekunder"]}
                          >
                            Lihat Detail Paket
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className={styles["fallback-kuis"]}>
                  <h3 className={styles["judul-fallback"]}>
                    Belum ada paket yang persis cocok dengan kombinasi kriteria Anda
                  </h3>
                  <p className={styles["teks-fallback"]}>
                    Untuk kombinasi jumlah perangkat, aktivitas, dan anggaran yang dipilih, belum
                    tersedia paket residensial yang memenuhi seluruh kriteria secara langsung. Anda
                    dapat menaikkan batas anggaran, ubah aktivitas utama, atau kurangi jumlah
                    perangkat, maupun berkonsultasi dengan Sales kami.
                  </p>
                  <div className={styles["baris-aksi-kuis"]}>
                    <button
                      type="button"
                      onClick={() => {
                        pindahFokusKuisRef.current = true;
                        setKuisSelesai(false);
                        setLangkahKuis(3);
                      }}
                      className={styles["tombol-terang-kuis"]}
                    >
                      Ubah Anggaran
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        pindahFokusKuisRef.current = true;
                        setKuisSelesai(false);
                        setLangkahKuis(2);
                      }}
                      className={styles["tombol-kembali-kuis"]}
                    >
                      Ubah Aktivitas
                    </button>
                    <button
                      type="button"
                      onClick={ulangiKuis}
                      className={styles["tombol-kembali-kuis"]}
                    >
                      Reset Kuis
                    </button>
                    <CtaWa
                      href={pesanWaKuis}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles["tombol-kuis-primary"]}
                    >
                      Konsultasi via WhatsApp Sales
                    </CtaWa>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      ) : null}

      <section aria-labelledby="judul-daftar-katalog" className={styles["section-katalog"]}>
        <h2 id="judul-daftar-katalog" className="sr-only">
          Daftar dan Filter Paket Internet
        </h2>

        <div className={styles["panel-kontrol"]}>
          <div className={styles["baris-filter-atas"]}>
            <div className={styles["pembungkus-cari"]}>
              <Search size={18} aria-hidden="true" className={styles["ikon-cari"]} />
              <input
                type="search"
                value={pencarian}
                onChange={(event) => setPencarian(event.target.value)}
                aria-label="Cari paket internet"
                placeholder="Cari paket, kecepatan, atau benefit (mis. Velo, 300 Mbps, Vidio)..."
                className={styles["input-cari"]}
              />
            </div>

            <div className={styles["kontrol-kanan"]}>
              <div className={styles["grup-sort"]}>
                <label htmlFor="filter-kecepatan-paket" className={styles["label-sort"]}>
                  <span>Kecepatan</span>
                </label>
                <select
                  id="filter-kecepatan-paket"
                  value={kecepatanFilter}
                  onChange={(event) => setKecepatanFilter(event.target.value as FilterKecepatan)}
                  className={styles["select-kontrol"]}
                >
                  <option value="semua">Semua</option>
                  <option value="50">&gt;= 50 Mbps</option>
                  <option value="100">&gt;= 100 Mbps</option>
                  <option value="250">&gt;= 250 Mbps</option>
                  <option value="500">&gt;= 500 Mbps</option>
                </select>
              </div>

              <div className={styles["grup-sort"]}>
                <label htmlFor="sort-katalog-paket" className={styles["label-sort"]}>
                  <SlidersHorizontal size={16} aria-hidden="true" />
                  <span>Urutkan</span>
                </label>
                <select
                  id="sort-katalog-paket"
                  value={sortAktif}
                  onChange={(event) => setSortAktif(event.target.value as OpsiSort)}
                  className={styles["select-kontrol"]}
                >
                  <option value="utama">Urutan Utama</option>
                  <option value="termurah">Harga: termurah</option>
                  <option value="termahal">Harga: termahal</option>
                  <option value="tercepat">Kecepatan Tertinggi</option>
                </select>
              </div>
            </div>
          </div>

          <p className={styles["catatan-ppn"]}>
            Harga besar di tiap kartu adalah total termasuk PPN 11%, dengan rincian harga dasar +
            PPN di bawahnya. Tampilan awal hanya paket rumah; paket Business ada di tab Business.
            Paket tanpa harga diterbitkan ditampilkan Hubungi Sales.
          </p>

          <div
            role="group"
            aria-label="Filter kategori paket"
            className={styles["daftar-kategori"]}
          >
            {DAFTAR_TAB_KATEGORI.map((tab) => {
              const aktif = kategoriAktif === tab.nilai;
              return (
                <button
                  key={tab.nilai}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => {
                    setKategoriAktif(tab.nilai);
                    if (tab.nilai === "business") {
                      setSegmenFilter("semua");
                    }
                    if (tab.nilai !== "internet_streaming") {
                      setSubTabAktif("Semua Streaming");
                    }
                    if (tab.nilai !== "semua") {
                    }
                  }}
                  className={`${styles["tombol-kategori"]} ${
                    aktif ? styles["tombol-kategori-aktif"] : ""
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.segmen ? (
                    <span
                      className={
                        tab.segmen === "Business"
                          ? styles["badge-segmen-business"]
                          : styles["badge-segmen-residensial"]
                      }
                    >
                      {tab.segmen}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {kategoriAktif === "internet_streaming" ? (
            <div className={styles["panel-subtab"]}>
              <div
                role="group"
                aria-label="Filter sub-paket Internet + Streaming"
                className={styles["daftar-subtab"]}
              >
                {DAFTAR_SUB_TAB_STREAMING.map((subTab) => {
                  const aktif = subTabAktif === subTab;
                  return (
                    <button
                      key={subTab}
                      type="button"
                      aria-pressed={aktif}
                      onClick={() => setSubTabAktif(subTab)}
                      className={`${styles["tombol-subtab"]} ${
                        aktif ? styles["tombol-subtab-aktif"] : ""
                      }`}
                    >
                      {subTab}
                    </button>
                  );
                })}
              </div>

              <div className={styles["daftar-indikator-ott"]}>
                {subTabIndikatorAktif.map((subTab) => {
                  const daftarBadge = petaIndikatorStreaming[subTab] ?? [];
                  return (
                    <div key={subTab} className={styles["kartu-indikator-ott"]}>
                      <span className={styles["judul-indikator-ott"]}>
                        Termasuk OTT di {subTab}:
                      </span>
                      <div className={styles["baris-badge-ott"]}>
                        {daftarBadge.map((badge) => (
                          <span key={badge} className={styles["badge-ott"]}>
                            {badge}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <div className={styles["baris-info-hasil"]}>
          <p
            ref={hasilFilterKatalogRef}
            tabIndex={-1}
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className={styles["teks-jumlah-hasil"]}
          >
            Menampilkan {paketHalamanIni.length} dari {paketTersaring.length} paket
            {kategoriAktif === "semua" ? " rumah" : kategoriAktif === "business" ? " Business" : ""}
          </p>
        </div>

        {paketTersaring.length === 0 ? (
          <div className={styles["keadaan-kosong"]}>
            <p className={styles["teks-kosong"]}>
              Tidak ada paket yang cocok dengan kata kunci atau filter Anda.
            </p>
            <button type="button" onClick={resetSemuaFilter} className={styles["tombol-reset"]}>
              Reset Filter
            </button>
          </div>
        ) : (
          <div className={styles["grid-paket"]}>
            {paketHalamanIni.map((paket) => (
              <KartuPaket
                key={paket.id}
                paket={paket}
                nomorWaSales={nomorWaSales}
                tampilkanSublabelKategori={
                  kategoriAktif === "semua" || kategoriAktif === "internet_streaming"
                }
                petaNamaAddon={petaNamaAddon}
              />
            ))}
          </div>
        )}

        {totalHalamanKatalog > 1 ? (
          <nav aria-label="Halaman katalog paket" className={styles["navigasi-halaman"]}>
            <button
              type="button"
              aria-disabled={halamanAktif <= 1 || undefined}
              onClick={() => pindahHalaman(halamanAktif - 1)}
              className={styles["tombol-kuis-sekunder"]}
            >
              Sebelumnya
            </button>
            <span aria-live="polite">
              Halaman {halamanAktif} dari {totalHalamanKatalog}
            </span>
            <button
              type="button"
              aria-disabled={halamanAktif >= totalHalamanKatalog || undefined}
              onClick={() => pindahHalaman(halamanAktif + 1)}
              className={styles["tombol-kuis-sekunder"]}
            >
              Berikutnya
            </button>
          </nav>
        ) : null}
      </section>

      <section
        id="rincian-tagihan"
        aria-labelledby="judul-estimator"
        className={styles["section-estimator"]}
      >
        <div className={styles["kepala-estimator"]}>
          <h2
            ref={judulEstimatorRef}
            id="judul-estimator"
            tabIndex={-1}
            className={styles["judul-estimator"]}
          >
            Rincian Tagihan Bulanan
          </h2>
          <p className={styles["deskripsi-estimator"]}>
            Pilih paket dan add-on perangkat maupun hiburan OTT. Rincian harga dasar, PPN 11%, dan
            total akhir termasuk PPN 11% ditampilkan jelas di ringkasan.
          </p>
        </div>

        {paketTerpilihEstimator ? (
          <div className={styles["grid-estimator"]}>
            <div className={styles["kolom-pilihan-estimator"]}>
              <div className={styles["grup-field"]}>
                <label htmlFor="pilih-paket-estimator" className={styles["label-field"]}>
                  {kategoriAktif === "business" ? "Pilih Paket Business" : "Pilih Paket Rumah"}
                </label>
                <select
                  id="pilih-paket-estimator"
                  value={paketTerpilihEstimator.slug}
                  onChange={(event) => setPaketEstimatorSlug(event.target.value)}
                  className={styles["select-kontrol"]}
                >
                  {daftarPaketEstimator.map((paket) => {
                    const teksHarga =
                      paket.hargaBulananIdr === null
                        ? "Hubungi Sales"
                        : `${formatRupiah(
                            hitungHargaDenganPpn(paket.hargaBulananIdr, paket.hargaTermasukPpn)
                          )}${paket.kategori === "myrepublic_air" ? "/30 hari" : "/bulan"} total termasuk PPN 11%`;
                    return (
                      <option key={paket.id} value={paket.slug}>
                        {formatNamaPaketLengkap(paket)} — {formatKecepatan(paket.kecepatanMbps)} (
                        {teksHarga})
                      </option>
                    );
                  })}
                </select>
              </div>

              <GrupCheckboxAddon
                judul={`Add-on Perangkat (${daftarAddonPerangkat.length} item)`}
                daftarAddon={daftarAddonPerangkat}
                setAddonGratisPaket={setAddonGratisPaket}
                setAddonGratisTerdeteksi={setAddonGratisTerdeteksi}
                petaDurasiAddonGratis={petaDurasiAddonGratis}
                setAddonDipilihManual={setAddonDipilihManual}
                onToggleAddon={tanganiToggleAddon}
              />

              {paketTerpilihEstimator.kategori === "business" ? (
                <p className={styles["catatan-ppn"]}>
                  Add-on OTT &amp; streaming tidak ditawarkan untuk paket Business; tanyakan opsi
                  hiburan kantor ke Sales.
                </p>
              ) : (
                <GrupCheckboxAddon
                  judul={`Add-on OTT & Streaming (${daftarAddonOtt.length} item)`}
                  daftarAddon={daftarAddonOtt}
                  setAddonGratisPaket={setAddonGratisPaket}
                  setAddonGratisTerdeteksi={setAddonGratisTerdeteksi}
                  petaDurasiAddonGratis={petaDurasiAddonGratis}
                  setAddonDipilihManual={setAddonDipilihManual}
                  onToggleAddon={tanganiToggleAddon}
                />
              )}
            </div>

            <aside className={styles["kartu-ringkasan-estimator"]}>
              <h3 className={styles["judul-ringkasan"]}>Rincian Tagihan</h3>
              <p role="status" className="sr-only">
                {hasilEstimasi && paketTerpilihEstimator.hargaBulananIdr !== null
                  ? `Total rincian tagihan ${formatRupiah(hasilEstimasi.total)} ${hasilEstimasi.labelPeriode === "Total/30 hari" ? "per 30 hari" : "per bulan"} termasuk PPN 11%.`
                  : "Total rincian tagihan belum dapat dihitung."}
              </p>
              <p className={styles["nama-paket-estimator"]}>
                {formatNamaPaketLengkap(paketTerpilihEstimator)} (
                {formatKecepatan(paketTerpilihEstimator.kecepatanMbps)})
              </p>

              {paketTerpilihEstimator.catatanPublik ? (
                <p className={styles["catatan-publik-estimator"]}>
                  {paketTerpilihEstimator.catatanPublik}
                </p>
              ) : null}

              <div className={styles["blok-chip-estimator"]}>
                <span className={styles["label-chip-estimator"]}>Add-on dipilih</span>
                {chipAddonEstimator.length > 0 ? (
                  <ul className={styles["daftar-chip-estimator"]} aria-label="Add-on dipilih">
                    {chipAddonEstimator.map((chip) => (
                      <li key={chip.slug} className={styles["chip-estimator"]}>
                        <span>{chip.label}</span>
                        <span className={styles["keterangan-chip-estimator"]}>
                          {chip.keterangan}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className={styles["chip-estimator"]}>Tanpa add-on</span>
                )}
              </div>

              {paketTerpilihEstimator.hargaBulananIdr === null ? (
                <>
                  <dl className={styles["daftar-rincian"]}>
                    <div className={styles["baris-rincian"]}>
                      <dt>Harga Paket</dt>
                      <dd className={styles["nilai-rincian"]}>Hubungi Sales</dd>
                    </div>
                    {hasilEstimasi?.addonBerbayar.map((addon) => (
                      <div key={addon.slug} className={styles["baris-rincian"]}>
                        <dt>
                          {formatNamaAddonDariSlug(addon.slug, petaNamaAddon)}
                          <span className={styles["label-gratis-struk"]}> termasuk PPN 11%</span>
                        </dt>
                        <dd className={styles["nilai-rincian"]}>
                          {formatRupiah(
                            hitungHargaDenganPpn(addon.hargaBulananIdr, addon.hargaTermasukPpn)
                          )}
                        </dd>
                      </div>
                    ))}
                    {hasilEstimasi?.slugAddonGratisTerdeteksi.map((slug) => (
                      <div key={slug} className={styles["baris-rincian"]}>
                        <dt>
                          {formatNamaAddonDariSlug(slug, petaNamaAddon)}{" "}
                          <span className={styles["label-gratis-struk"]}>
                            {petaDurasiAddonGratis.has(slug)
                              ? `gratis ${petaDurasiAddonGratis.get(slug)}`
                              : "termasuk paket"}
                          </span>
                        </dt>
                        <dd className={styles["nilai-rincian"]}>Rp0</dd>
                      </div>
                    ))}
                  </dl>
                  <p className={styles["catatan-estimator"]}>
                    Total belum dapat dihitung karena harga paket tersedia melalui konfirmasi Sales
                    MyRepublic. Hubungi tim Sales kami untuk penawaran resmi beserta rincian tagihan
                    bulanan.
                  </p>
                  <CtaWa
                    href={tautanWaEstimator}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles["cta-estimator"]}
                  >
                    Tanya Penawaran via WhatsApp Sales
                  </CtaWa>
                </>
              ) : hasilEstimasi ? (
                <>
                  <dl className={styles["daftar-rincian"]}>
                    <div className={styles["baris-rincian"]}>
                      <dt>
                        Harga Paket
                        <span className={styles["label-gratis-struk"]}>
                          {" "}
                          harga dasar
                          {paketTerpilihEstimator.hargaTermasukPpn
                            ? `, total ${formatRupiah(paketTerpilihEstimator.hargaBulananIdr)} termasuk PPN 11%`
                            : ""}
                        </span>
                      </dt>
                      <dd className={styles["nilai-rincian"]}>
                        {formatRupiah(
                          hitungHargaDasar(
                            paketTerpilihEstimator.hargaBulananIdr,
                            paketTerpilihEstimator.hargaTermasukPpn
                          )
                        )}
                      </dd>
                    </div>
                    {hasilEstimasi.addonBerbayar.map((addon) => (
                      <div key={addon.slug} className={styles["baris-rincian"]}>
                        <dt>
                          {formatNamaAddonDariSlug(addon.slug, petaNamaAddon)}
                          <span className={styles["label-gratis-struk"]}>
                            {" "}
                            harga dasar
                            {addon.hargaTermasukPpn
                              ? `, total ${formatRupiah(addon.hargaBulananIdr)} termasuk PPN 11%`
                              : ""}
                          </span>
                        </dt>
                        <dd className={styles["nilai-rincian"]}>
                          {formatRupiah(
                            hitungHargaDasar(addon.hargaBulananIdr, addon.hargaTermasukPpn)
                          )}
                        </dd>
                      </div>
                    ))}
                    {hasilEstimasi.slugAddonGratisTerdeteksi.map((slug) => (
                      <div key={slug} className={styles["baris-rincian"]}>
                        <dt>
                          {formatNamaAddonDariSlug(slug, petaNamaAddon)}{" "}
                          <span className={styles["label-gratis-struk"]}>
                            {petaDurasiAddonGratis.has(slug)
                              ? `gratis ${petaDurasiAddonGratis.get(slug)}`
                              : "termasuk paket"}
                          </span>
                        </dt>
                        <dd className={styles["nilai-rincian"]}>Rp0</dd>
                      </div>
                    ))}
                    <div className={`${styles["baris-rincian"]} ${styles["baris-subtotal"]}`}>
                      <dt>Subtotal sebelum PPN</dt>
                      <dd className={styles["nilai-rincian"]}>
                        {formatRupiah(hasilEstimasi.subtotal)}
                      </dd>
                    </div>
                    <div className={styles["baris-rincian"]}>
                      <dt>PPN 11%</dt>
                      <dd className={styles["nilai-rincian"]}>{formatRupiah(hasilEstimasi.ppn)}</dd>
                    </div>
                    <div className={styles["baris-total"]}>
                      <dt>{hasilEstimasi.labelPeriode}</dt>
                      <dd>{formatRupiah(hasilEstimasi.total)}</dd>
                    </div>
                  </dl>
                  <p className={styles["catatan-total-estimator"]}>
                    Total akhir di atas sudah termasuk PPN 11%.
                    {paketTerpilihEstimator.hargaTermasukPpn ||
                    hasilEstimasi.addonBerbayar.some((addon) => addon.hargaTermasukPpn)
                      ? " Komponen yang sudah termasuk PPN tidak dikenai PPN lagi."
                      : ""}
                  </p>
                  <CtaWa
                    href={tautanWaEstimator}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles["cta-estimator"]}
                  >
                    Langganan via WhatsApp
                  </CtaWa>
                </>
              ) : null}
            </aside>
          </div>
        ) : null}
      </section>
    </div>
  );
}
