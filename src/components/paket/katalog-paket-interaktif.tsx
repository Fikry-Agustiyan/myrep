"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { tanganiTabModalTerbuka } from "@/components/fokus-dialog";
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import { TogglePpn } from "@/components/paket/toggle-ppn";
import { TabelPerbandingan } from "@/components/tabel-perbandingan/tabel-perbandingan";
import {
  LABEL_KATEGORI_PAKET,
  buatPetaNamaAddon,
  buatTautanWaPaket,
  formatNamaAddonDariSlug,
  formatNamaPaketLengkap,
  hitungRingkasanAddonDanTagihan,
  type AddonOttPublik,
  type AddonPerangkatPublik,
  type KategoriPaket,
  type PaketPublik,
} from "@/lib/katalog/cakupan-lokasi";
import {
  formatKecepatan,
  formatRupiah,
  hitungDiskonPersen,
  hitungHargaDenganPpn,
} from "@/lib/validasi/harga-dan-ppn";
import { KODE_ERROR, buatResponsError, type ResponsError } from "@/lib/validasi/kode-error";
import { rekomendasiPaketKuis, type AktivitasKuis } from "@/lib/validasi/kuis-paket";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import styles from "./katalog-paket-interaktif.module.css";

export interface PropsKatalogPaketInteraktif {
  daftarPaket: PaketPublik[];
  daftarAddonPerangkat: AddonPerangkatPublik[];
  daftarAddonOtt: AddonOttPublik[];
  nomorWaSales: string;
  kategoriAwal?: string;
  subTabAwal?: string;
  sortAwal?: string;
  ppnAwal?: boolean;
  qAwal?: string;
  paketEstimatorAwal?: string;
  segmenAwal?: string;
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
  { nilai: "semua", label: "Semua", segmen: null },
  { nilai: "internet_only", label: "Internet Only", segmen: "Residensial" },
  { nilai: "internet_streaming", label: "Internet + Streaming", segmen: "Residensial" },
  { nilai: "internet_tv", label: "Internet + TV", segmen: "Residensial" },
  { nilai: "mygamer", label: "MyGamer", segmen: "Residensial" },
  { nilai: "myrepublic_air", label: "MyRepublic Air", segmen: "Residensial" },
  { nilai: "business", label: "Business", segmen: "Business" },
];

const TAB_KATEGORI_PERBANDINGAN = DAFTAR_TAB_KATEGORI.filter(
  (tab): tab is { nilai: KategoriPaket; label: string; segmen: "Residensial" | "Business" } =>
    tab.nilai !== "semua"
);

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
  { label: "Maks. Rp50.000/bln", nilai: 50000, keterangan: "Sebelum PPN 11%" },
  { label: "Maks. Rp250.000/bln", nilai: 250000, keterangan: "Sebelum PPN 11%" },
  { label: "Maks. Rp400.000/bln", nilai: 400000, keterangan: "Sebelum PPN 11%" },
  { label: "Maks. Rp650.000/bln", nilai: 650000, keterangan: "Sebelum PPN 11%" },
  { label: "Maks. Rp1.500.000/bln", nilai: 1500000, keterangan: "Sebelum PPN 11%" },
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

function normalisasiKategoriAwal(kategoriAwal?: string, segmenAwal?: string): FilterKategori {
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
  const standarPertama = daftarPaket.find(
    (item) => item.hargaBulananIdr !== null && !item.sumberSekunder
  );
  if (standarPertama) {
    return standarPertama.slug;
  }
  return daftarPaket[0]?.slug ?? "";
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

function ambilHargaUntukSort(paket: PaketPublik, modePpn: boolean): number | null {
  if (paket.hargaBulananIdr === null) {
    return null;
  }
  if (paket.sumberSekunder || !modePpn) {
    return paket.hargaBulananIdr;
  }
  return hitungHargaDenganPpn(paket.hargaBulananIdr, paket.hargaTermasukPpn);
}

interface ItemAddonCheckbox {
  id: string;
  slug: string;
  nama: string;
  hargaBulananIdr: number;
  hargaCoretIdr: number | null;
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
          const diskon = hitungDiskonPersen(addon.hargaBulananIdr, addon.hargaCoretIdr);

          return (
            <label
              key={addon.id}
              className={`${styles["item-checkbox-addon"]} ${
                termasukGratis ? styles["item-checkbox-addon-gratis"] : ""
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
                        {addon.hargaCoretIdr ? (
                          <span className={styles["harga-coret"]}>
                            {formatRupiah(addon.hargaCoretIdr)}
                          </span>
                        ) : null}
                        {formatRupiah(addon.hargaBulananIdr)}
                      </>
                    )}
                  </span>
                </div>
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
  ppnAwal = false,
  qAwal = "",
  paketEstimatorAwal,
  segmenAwal,
  kecepatanAwal,
}: PropsKatalogPaketInteraktif) {
  const [kategoriAktif, setKategoriAktif] = useState<FilterKategori>(() =>
    normalisasiKategoriAwal(kategoriAwal, segmenAwal)
  );
  const [subTabAktif, setSubTabAktif] = useState<SubTabStreaming>(() =>
    normalisasiSubTabAwal(subTabAwal)
  );
  const [sortAktif, setSortAktif] = useState<OpsiSort>(() => normalisasiSortAwal(sortAwal));
  const [modePpn, setModePpn] = useState<boolean>(ppnAwal);
  const [pencarian, setPencarian] = useState<string>(qAwal);
  const [segmenFilter, setSegmenFilter] = useState<FilterSegmen>(() =>
    normalisasiSegmenAwal(segmenAwal, kategoriAwal)
  );
  const [kecepatanFilter, setKecepatanFilter] = useState<FilterKecepatan>(() =>
    normalisasiKecepatanAwal(kecepatanAwal)
  );
  const [kategoriPerbandingan, setKategoriPerbandingan] = useState<KategoriPaket>(() => {
    const awal = normalisasiKategoriAwal(kategoriAwal, segmenAwal);
    return awal !== "semua" ? awal : "internet_only";
  });

  const [langkahKuis, setLangkahKuis] = useState<1 | 2 | 3>(1);
  const [jumlahPerangkatKuis, setJumlahPerangkatKuis] = useState<number | null>(null);
  const [aktivitasKuis, setAktivitasKuis] = useState<AktivitasKuis | null>(null);
  const [anggaranKuis, setAnggaranKuis] = useState<number | null>(null);
  const [kuisSelesai, setKuisSelesai] = useState<boolean>(false);

  const [slugBandingkan, setSlugBandingkan] = useState<string[]>([]);
  const [errorBandingkan, setErrorBandingkan] = useState<ResponsError | null>(null);
  const [modalBandingkanTerbuka, setModalBandingkanTerbuka] = useState<boolean>(false);
  const dialogBandingkanRef = useRef<HTMLDivElement | null>(null);
  const tombolTutupModalRef = useRef<HTMLButtonElement | null>(null);
  const tombolBukaModalRef = useRef<HTMLButtonElement | null>(null);
  const tabBandingkanRef = useRef<Array<HTMLButtonElement | null>>([]);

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

  const paketBandingkan = useMemo(() => {
    const petaPaket = new Map(daftarPaket.map((item) => [item.slug, item]));
    return slugBandingkan
      .map((slug) => petaPaket.get(slug))
      .filter((item): item is PaketPublik => item !== undefined);
  }, [daftarPaket, slugBandingkan]);

  useEffect(() => {
    if (paketBandingkan.length > 0) {
      document.body.dataset.compareTrayAktif = "true";
    } else {
      delete document.body.dataset.compareTrayAktif;
    }

    return () => {
      delete document.body.dataset.compareTrayAktif;
    };
  }, [paketBandingkan.length]);

  useEffect(() => {
    if (!modalBandingkanTerbuka) {
      return;
    }

    tombolTutupModalRef.current?.focus();

    function tanganiTombol(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setModalBandingkanTerbuka(false);
        requestAnimationFrame(() => {
          tombolBukaModalRef.current?.focus();
        });
        return;
      }

      tanganiTabModalTerbuka(event, dialogBandingkanRef.current);
    }

    document.addEventListener("keydown", tanganiTombol);
    return () => {
      document.removeEventListener("keydown", tanganiTombol);
    };
  }, [modalBandingkanTerbuka]);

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

    if (modePpn) {
      params.set("ppn", "1");
    } else {
      params.delete("ppn");
    }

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
  }, [kategoriAktif, subTabAktif, sortAktif, kecepatanFilter, modePpn, pencarian, segmenFilter]);

  const paketTersaring = useMemo(() => {
    const kueriKecil = pencarian.trim().toLowerCase();
    const batasKecepatanMin = kecepatanFilter === "semua" ? 0 : Number(kecepatanFilter);

    const tersaring = daftarPaket.filter((paket) => {
      if (segmenFilter !== "semua" && kategoriAktif === "semua" && paket.kategori === "business") {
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
      return tersaring;
    }

    const hasilUrut = [...tersaring];

    if (sortAktif === "termurah" || sortAktif === "termahal") {
      hasilUrut.sort((kiri, kanan) => {
        const hargaKiri = ambilHargaUntukSort(kiri, modePpn);
        const hargaKanan = ambilHargaUntukSort(kanan, modePpn);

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
      const hargaKiri = kiri.hargaBulananIdr ?? Number.MAX_SAFE_INTEGER;
      const hargaKanan = kanan.hargaBulananIdr ?? Number.MAX_SAFE_INTEGER;
      return hargaKiri - hargaKanan;
    });

    return hasilUrut;
  }, [
    daftarPaket,
    segmenFilter,
    kategoriAktif,
    subTabAktif,
    kecepatanFilter,
    pencarian,
    sortAktif,
    modePpn,
  ]);

  const tabPerbandinganTerlihat = TAB_KATEGORI_PERBANDINGAN.filter(
    (tab) => segmenFilter === "semua" || tab.nilai !== "business"
  );

  const kategoriPerbandinganEfektif =
    segmenFilter !== "semua" && kategoriPerbandingan === "business"
      ? "internet_only"
      : kategoriPerbandingan;

  const paketPerbandinganF9 = useMemo(() => {
    return daftarPaket.filter(
      (paket) =>
        paket.kategori === kategoriPerbandinganEfektif &&
        (segmenFilter === "semua" || paket.kategori !== "business")
    );
  }, [daftarPaket, kategoriPerbandinganEfektif, segmenFilter]);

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
      segmenFilter === "semua"
        ? daftarPaket
        : daftarPaket.filter((item) => item.kategori !== "business"),
    [daftarPaket, segmenFilter]
  );

  const paketTerpilihEstimator = useMemo(() => {
    return (
      daftarPaketEstimator.find((item) => item.slug === paketEstimatorSlug) ??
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
    setKategoriAktif("semua");
    setSubTabAktif("Semua Streaming");
    setSortAktif("utama");
    setKecepatanFilter("semua");
    setPencarian("");
    setSegmenFilter("semua");
  }

  function tanganiToggleBandingkan(paket: PaketPublik) {
    if (slugBandingkan.includes(paket.slug)) {
      setErrorBandingkan(null);
      setSlugBandingkan((sebelum) => sebelum.filter((slug) => slug !== paket.slug));
      return;
    }

    if (slugBandingkan.length >= 3) {
      setErrorBandingkan(buatResponsError(KODE_ERROR.BATAS_BANDINGKAN_TERCAPAI));
      return;
    }

    setErrorBandingkan(null);
    setSlugBandingkan((sebelum) => [...sebelum, paket.slug]);
  }

  function tutupModalBandingkan() {
    setModalBandingkanTerbuka(false);
    requestAnimationFrame(() => {
      tombolBukaModalRef.current?.focus();
    });
  }

  function tanganiPilihDiEstimator(slug: string) {
    setPaketEstimatorSlug(slug);
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById("estimator")
      ?.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
  }

  function tanganiToggleAddon(slug: string) {
    setAddonDipilihSlugs((sebelum) =>
      sebelum.includes(slug) ? sebelum.filter((item) => item !== slug) : [...sebelum, slug]
    );
  }

  function ulangiKuis() {
    setJumlahPerangkatKuis(null);
    setAktivitasKuis(null);
    setAnggaranKuis(null);
    setKuisSelesai(false);
    setLangkahKuis(1);
  }

  function tanganiKeyboardTabPerbandingan(
    event: ReactKeyboardEvent<HTMLButtonElement>,
    indeks: number
  ) {
    const jumlah = tabPerbandinganTerlihat.length;
    let indeksBaru: number | null = null;

    if (event.key === "ArrowRight") {
      indeksBaru = (indeks + 1) % jumlah;
    } else if (event.key === "ArrowLeft") {
      indeksBaru = (indeks - 1 + jumlah) % jumlah;
    } else if (event.key === "Home") {
      indeksBaru = 0;
    } else if (event.key === "End") {
      indeksBaru = jumlah - 1;
    }

    if (indeksBaru !== null) {
      event.preventDefault();
      const tabBaru = tabPerbandinganTerlihat[indeksBaru];
      if (tabBaru) {
        setKategoriPerbandingan(tabBaru.nilai);
        tabBandingkanRef.current[indeksBaru]?.focus();
      }
    }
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

  const tautanDaftarEstimator = paketTerpilihEstimator
    ? addonBerbayarUntukUrl.length > 0
      ? `/daftar?paket=${paketTerpilihEstimator.slug}&addon=${addonBerbayarUntukUrl.join(",")}`
      : `/daftar?paket=${paketTerpilihEstimator.slug}`
    : "/daftar";

  const tautanWaEstimator = paketTerpilihEstimator
    ? addonBerbayarUntukUrl.length > 0
      ? buatTautanWa(
          nomorWaSales,
          `${
            paketTerpilihEstimator.sumberSekunder
              ? "Halo Sales Business MyRepublic, saya ingin konfirmasi penawaran paket"
              : "Halo Sales MyRepublic, saya ingin menanyakan harga dan detail paket"
          } ${formatNamaPaketLengkap(paketTerpilihEstimator)} dengan add-on ${addonBerbayarUntukUrl
            .map((slug) => formatNamaAddonDariSlug(slug, petaNamaAddon))
            .join(", ")}.`
        )
      : buatTautanWaPaket(paketTerpilihEstimator, modePpn, nomorWaSales)
    : buatTautanWa(
        nomorWaSales,
        "Halo Sales MyRepublic, saya ingin bertanya tentang paket internet."
      );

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
              Menampilkan pilihan paket fiber untuk hunian{" "}
              {segmenFilter === "apartemen" ? "apartemen" : "residensial"} (tidak termasuk paket
              Business).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSegmenFilter("semua")}
            className={styles["tombol-kuis-sekunder"]}
          >
            Tampilkan Semua Termasuk Business
          </button>
        </div>
      ) : null}

      <section aria-labelledby="judul-kuis-paket" className={styles["panel-kuis"]}>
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
              onClick={() => {
                setKuisSelesai(false);
                setLangkahKuis(1);
              }}
              className={`${styles["tab-langkah"]} ${
                !kuisSelesai && langkahKuis === 1 ? styles["tab-langkah-aktif"] : ""
              }`}
            >
              1. Perangkat
            </button>
            <button
              type="button"
              aria-current={!kuisSelesai && langkahKuis === 2 ? "step" : undefined}
              onClick={() => {
                setKuisSelesai(false);
                setLangkahKuis(2);
              }}
              className={`${styles["tab-langkah"]} ${
                !kuisSelesai && langkahKuis === 2 ? styles["tab-langkah-aktif"] : ""
              }`}
            >
              2. Aktivitas
            </button>
            <button
              type="button"
              aria-current={!kuisSelesai && langkahKuis === 3 ? "step" : undefined}
              onClick={() => {
                setKuisSelesai(false);
                setLangkahKuis(3);
              }}
              className={`${styles["tab-langkah"]} ${
                !kuisSelesai && langkahKuis === 3 ? styles["tab-langkah-aktif"] : ""
              }`}
            >
              3. Anggaran
            </button>
          </nav>
        </div>

        {!kuisSelesai ? (
          <div className={styles["blok-pertanyaan-kuis"]}>
            {langkahKuis === 1 ? (
              <>
                <h3 className={styles["judul-pertanyaan"]}>
                  Langkah 1 dari 3: Berapa jumlah perangkat yang sering terhubung?
                </h3>
                <div className={styles["grid-opsi-kuis"]}>
                  {OPSI_PERANGKAT_KUIS.map((opsi) => (
                    <button
                      key={opsi.nilai}
                      type="button"
                      aria-pressed={jumlahPerangkatKuis === opsi.nilai}
                      onClick={() => {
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
                <h3 className={styles["judul-pertanyaan"]}>
                  Langkah 2 dari 3: Apa aktivitas internet utama Anda?
                </h3>
                <div className={styles["grid-opsi-kuis"]}>
                  {OPSI_AKTIVITAS_KUIS.map((opsi) => (
                    <button
                      key={opsi.nilai}
                      type="button"
                      aria-pressed={aktivitasKuis === opsi.nilai}
                      onClick={() => {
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
                    onClick={() => setLangkahKuis(1)}
                    className={styles["tombol-kembali-kuis"]}
                  >
                    Kembali ke Langkah 1
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className={styles["judul-pertanyaan"]}>
                  Langkah 3 dari 3: Berapa anggaran maksimal bulanan sebelum PPN 11%?
                </h3>
                <div className={styles["grid-opsi-kuis"]}>
                  {OPSI_ANGGARAN_KUIS.map((opsi) => (
                    <button
                      key={opsi.nilai}
                      type="button"
                      aria-pressed={anggaranKuis === opsi.nilai}
                      onClick={() => {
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
                    onClick={() => setLangkahKuis(2)}
                    className={styles["tombol-kembali-kuis"]}
                  >
                    Kembali ke Langkah 2
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className={styles["blok-pertanyaan-kuis"]} aria-live="polite">
            <div className={styles["ringkasan-jawaban-kuis"]}>
              <span>
                Pilihan Anda: <strong>{labelPerangkatTerpilih}</strong> ·{" "}
                <strong>{labelAktivitasTerpilih}</strong> · <strong>{labelAnggaranTerpilih}</strong>
              </span>
              <button type="button" onClick={ulangiKuis} className={styles["tombol-kembali-kuis"]}>
                Ubah Jawaban Kuis
              </button>
            </div>

            {hasilKuis.length > 0 ? (
              <div className={styles["grid-hasil-kuis"]}>
                {hasilKuis.map((item) => {
                  const akhiranPeriode =
                    item.paket.kategori === "myrepublic_air" ? "/30 hari" : "/bulan";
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
                        Estimasi termasuk PPN 11%: {formatRupiah(item.estimasiDenganPpnIdr)}
                        {akhiranPeriode}
                      </p>
                      <div className={styles["aksi-hasil-kuis"]}>
                        <Link
                          href={`/daftar?paket=${item.paket.slug}`}
                          className={styles["tombol-kuis-primary"]}
                        >
                          Langganan Sekarang
                        </Link>
                        <button
                          type="button"
                          onClick={() => tanganiPilihDiEstimator(item.paket.slug)}
                          className={styles["tombol-kuis-sekunder"]}
                        >
                          Pilih di Estimator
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
                  <a
                    href={pesanWaKuis}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles["tombol-kuis-primary"]}
                  >
                    Konsultasi via WhatsApp Sales
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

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

              <TogglePpn
                modePpn={modePpn}
                onChange={setModePpn}
                ariaLabel="Pilih tampilan harga PPN"
              />
            </div>
          </div>

          <p className={styles["catatan-ppn"]}>
            {modePpn
              ? "Harga paket Residensial & MyRepublic Air ditampilkan setelah ditambah PPN 11%. Paket Business ditampilkan setelah ditambah PPN 11% dari harga resmi; paket tanpa harga diterbitkan ditampilkan Hubungi Sales."
              : "Harga paket Residensial & MyRepublic Air ditampilkan sebelum PPN 11%. Paket Business menampilkan harga resmi belum termasuk PPN 11%; paket tanpa harga diterbitkan ditampilkan Hubungi Sales."}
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
                      setKategoriPerbandingan(tab.nilai);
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
          <p className={styles["teks-jumlah-hasil"]}>Menampilkan {paketTersaring.length} paket</p>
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
            {paketTersaring.map((paket) => (
              <KartuPaket
                key={paket.id}
                paket={paket}
                nomorWaSales={nomorWaSales}
                modePpn={modePpn}
                tampilkanSublabelKategori={
                  kategoriAktif === "semua" || kategoriAktif === "internet_streaming"
                }
                terpilihBandingkan={slugBandingkan.includes(paket.slug)}
                onToggleBandingkan={tanganiToggleBandingkan}
              />
            ))}
          </div>
        )}
      </section>

      <section
        id="perbandingan-paket"
        aria-labelledby="judul-perbandingan-paket"
        className={styles["section-perbandingan"]}
      >
        <div className={styles["kepala-perbandingan"]}>
          <div className={styles["blok-judul-perbandingan"]}>
            <h2 id="judul-perbandingan-paket" className={styles["judul-perbandingan"]}>
              Perbandingan Paket per Kategori
            </h2>
            <p className={styles["deskripsi-perbandingan"]}>
              Bandingkan kecepatan, harga, add-on gratis, dan benefit utama seluruh paket dalam satu
              tabel ringkas tanpa berpindah halaman.
            </p>
          </div>
          <span className={styles["badge-mode-ppn"]}>
            {modePpn ? "Harga: Total Termasuk PPN 11%" : "Harga: Sebelum PPN 11%"}
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Kategori tabel perbandingan paket"
          className={styles["daftar-kategori"]}
        >
          {tabPerbandinganTerlihat.map((tab, indeks) => {
            const aktif = kategoriPerbandinganEfektif === tab.nilai;
            return (
              <button
                key={tab.nilai}
                ref={(el) => {
                  tabBandingkanRef.current[indeks] = el;
                }}
                id={`tab-bandingkan-${tab.nilai}`}
                type="button"
                role="tab"
                aria-selected={aktif}
                aria-controls="panel-perbandingan-paket"
                tabIndex={aktif ? 0 : -1}
                onClick={() => setKategoriPerbandingan(tab.nilai)}
                onKeyDown={(event) => tanganiKeyboardTabPerbandingan(event, indeks)}
                className={`${styles["tombol-kategori"]} ${
                  aktif ? styles["tombol-kategori-aktif"] : ""
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          id="panel-perbandingan-paket"
          role="tabpanel"
          aria-labelledby={`tab-bandingkan-${kategoriPerbandinganEfektif}`}
        >
          <TabelPerbandingan
            modeTabel="baris"
            daftarPaket={paketPerbandinganF9}
            modePpn={modePpn}
            nomorWaSales={nomorWaSales}
            petaNamaAddon={petaNamaAddon}
          />
        </div>
      </section>

      <section
        id="estimator"
        aria-labelledby="judul-estimator"
        className={styles["section-estimator"]}
      >
        <div className={styles["kepala-estimator"]}>
          <h2 id="judul-estimator" className={styles["judul-estimator"]}>
            Estimator Tagihan Bulanan
          </h2>
          <p className={styles["deskripsi-estimator"]}>
            Pilih paket dan add-on perangkat maupun hiburan OTT untuk menghitung perkiraan tagihan
            lengkap dengan PPN 11%.
          </p>
        </div>

        {paketTerpilihEstimator ? (
          <div className={styles["grid-estimator"]}>
            <div className={styles["kolom-pilihan-estimator"]}>
              <div className={styles["grup-field"]}>
                <label htmlFor="pilih-paket-estimator" className={styles["label-field"]}>
                  Pilih Paket Internet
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
                        : `${formatRupiah(paket.hargaBulananIdr)}${
                            paket.kategori === "myrepublic_air" ? "/30 hari" : "/bulan"
                          }${paket.sumberSekunder ? " (Estimasi inkl. PPN)" : ""}`;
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

              <GrupCheckboxAddon
                judul={`Add-on OTT & Streaming (${daftarAddonOtt.length} item)`}
                daftarAddon={daftarAddonOtt}
                setAddonGratisPaket={setAddonGratisPaket}
                setAddonGratisTerdeteksi={setAddonGratisTerdeteksi}
                petaDurasiAddonGratis={petaDurasiAddonGratis}
                setAddonDipilihManual={setAddonDipilihManual}
                onToggleAddon={tanganiToggleAddon}
              />
            </div>

            <aside aria-live="polite" className={styles["kartu-ringkasan-estimator"]}>
              <h3 className={styles["judul-ringkasan"]}>Rincian Estimasi Tagihan</h3>
              <p className={styles["nama-paket-estimator"]}>
                {formatNamaPaketLengkap(paketTerpilihEstimator)} (
                {formatKecepatan(paketTerpilihEstimator.kecepatanMbps)})
              </p>

              {paketTerpilihEstimator.catatanPublik ? (
                <p className={styles["catatan-publik-estimator"]}>
                  {paketTerpilihEstimator.catatanPublik}
                </p>
              ) : null}

              {paketTerpilihEstimator.hargaBulananIdr === null ? (
                <>
                  <dl className={styles["daftar-rincian"]}>
                    <div className={styles["baris-rincian"]}>
                      <dt>Harga Paket</dt>
                      <dd className={styles["nilai-rincian"]}>Hubungi Sales</dd>
                    </div>
                    {hasilEstimasi?.addonBerbayar.map((addon) => (
                      <div key={addon.slug} className={styles["baris-rincian"]}>
                        <dt>{formatNamaAddonDariSlug(addon.slug, petaNamaAddon)}</dt>
                        <dd className={styles["nilai-rincian"]}>
                          {formatRupiah(addon.hargaBulananIdr)}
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
                    MyRepublic. Hubungi tim Sales kami untuk penawaran resmi beserta estimasi
                    tagihan bulanan.
                  </p>
                  <a
                    href={tautanWaEstimator}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles["cta-estimator"]}
                  >
                    Tanya Penawaran via WhatsApp Sales
                  </a>
                </>
              ) : (
                <>
                  {paketTerpilihEstimator.sumberSekunder ? (
                    <p className={styles["catatan-estimator"]}>
                      Paket Business menampilkan estimasi harga termasuk PPN 11% dari listing
                      sekunder. Konfirmasi penawaran resmi dan ketersediaan add-on melalui Sales
                      Business.
                    </p>
                  ) : null}

                  {hasilEstimasi ? (
                    <dl className={styles["daftar-rincian"]}>
                      <div className={styles["baris-rincian"]}>
                        <dt>
                          {paketTerpilihEstimator.hargaTermasukPpn
                            ? "Harga Paket (Estimasi inkl. PPN)"
                            : "Harga Paket Dasar"}
                        </dt>
                        <dd className={styles["nilai-rincian"]}>
                          {formatRupiah(paketTerpilihEstimator.hargaBulananIdr)}
                        </dd>
                      </div>
                      {hasilEstimasi.addonBerbayar.map((addon) => (
                        <div key={addon.slug} className={styles["baris-rincian"]}>
                          <dt>{formatNamaAddonDariSlug(addon.slug, petaNamaAddon)}</dt>
                          <dd className={styles["nilai-rincian"]}>
                            {formatRupiah(addon.hargaBulananIdr)}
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
                        <dt>Subtotal</dt>
                        <dd className={styles["nilai-rincian"]}>
                          {formatRupiah(hasilEstimasi.subtotal)}
                        </dd>
                      </div>
                      <div className={styles["baris-rincian"]}>
                        <dt>PPN 11%</dt>
                        <dd className={styles["nilai-rincian"]}>
                          {formatRupiah(hasilEstimasi.ppn)}
                        </dd>
                      </div>
                      <div className={styles["baris-total"]}>
                        <dt>{hasilEstimasi.labelPeriode}</dt>
                        <dd>{formatRupiah(hasilEstimasi.total)}</dd>
                      </div>
                    </dl>
                  ) : null}

                  {paketTerpilihEstimator.sumberSekunder ? (
                    <a
                      href={tautanWaEstimator}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles["cta-estimator"]}
                    >
                      Konfirmasi Penawaran via WhatsApp Sales
                    </a>
                  ) : (
                    <Link href={tautanDaftarEstimator} className={styles["cta-estimator"]}>
                      Lanjut Daftar dengan Pilihan Ini
                    </Link>
                  )}
                </>
              )}
            </aside>
          </div>
        ) : null}
      </section>

      {paketBandingkan.length > 0 ? (
        <div
          role="region"
          aria-label="Daftar paket terpilih untuk dibandingkan"
          className={styles["tray-bandingkan"]}
        >
          <div className={styles["wadah-tray"]}>
            <div aria-live="polite" role="status">
              {errorBandingkan ? (
                <div className={styles["peringatan-bandingkan"]}>
                  {`${errorBandingkan.pesan} (${errorBandingkan.kode})`}
                </div>
              ) : null}
            </div>

            <div className={styles["isi-tray"]}>
              <div className={styles["daftar-chip-tray"]}>
                {paketBandingkan.map((paket) => {
                  const namaLengkap = formatNamaPaketLengkap(paket);
                  return (
                    <span key={paket.id} className={styles["chip-tray"]}>
                      <span>{namaLengkap}</span>
                      <button
                        type="button"
                        aria-label={`Hapus ${namaLengkap} dari perbandingan`}
                        onClick={() => tanganiToggleBandingkan(paket)}
                        className={styles["tombol-hapus-chip"]}
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    </span>
                  );
                })}
              </div>

              <div className={styles["aksi-tray"]}>
                <button
                  type="button"
                  onClick={() => {
                    setSlugBandingkan([]);
                    setErrorBandingkan(null);
                    setModalBandingkanTerbuka(false);
                  }}
                  className={styles["tombol-kosongkan-tray"]}
                >
                  Kosongkan
                </button>
                <button
                  ref={tombolBukaModalRef}
                  type="button"
                  onClick={() => setModalBandingkanTerbuka(true)}
                  className={styles["tombol-buka-bandingkan"]}
                >
                  Bandingkan ({paketBandingkan.length})
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {modalBandingkanTerbuka && paketBandingkan.length > 0 ? (
        <div
          className={styles["latar-modal"]}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              tutupModalBandingkan();
            }
          }}
        >
          <div
            ref={dialogBandingkanRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="judul-modal-bandingkan"
            className={styles["kotak-modal"]}
          >
            <div className={styles["kepala-modal"]}>
              <h2 id="judul-modal-bandingkan" className={styles["judul-modal"]}>
                Perbandingan Paket ({paketBandingkan.length} paket)
              </h2>
              <button
                ref={tombolTutupModalRef}
                type="button"
                aria-label="Tutup tabel perbandingan"
                onClick={tutupModalBandingkan}
                className={styles["tombol-tutup-modal"]}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <TabelPerbandingan
              modeTabel="kolom"
              daftarPaket={paketBandingkan}
              modePpn={modePpn}
              nomorWaSales={nomorWaSales}
              petaNamaAddon={petaNamaAddon}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
