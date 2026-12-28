"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { MessageCircle, Search, SlidersHorizontal } from "lucide-react";
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import {
  LABEL_KATEGORI_PAKET,
  ambilBiayaInstalasiIdr,
  ambilLabelBiayaInstalasi,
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
  const hasilFilterKatalogRef = useRef<HTMLParagraphElement | null>(null);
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

  const daftarPaketEstimator = useMemo(
    () =>
      kategoriAktif === "semua"
        ? daftarPaket.filter((item) => item.kategori !== "business")
        : daftarPaket.filter(
            (item) =>
              item.kategori === kategoriAktif &&
              (kategoriAktif !== "internet_streaming" ||
                subTabAktif === "Semua Streaming" ||
                item.subTab === subTabAktif)
          ),
    [daftarPaket, kategoriAktif, subTabAktif]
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

  function tanganiToggleAddon(slug: string) {
    setAddonDipilihSlugs((sebelum) =>
      sebelum.includes(slug) ? sebelum.filter((item) => item !== slug) : [...sebelum, slug]
    );
  }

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

  const biayaInstalasiIdr = paketTerpilihEstimator
    ? ambilBiayaInstalasiIdr(paketTerpilihEstimator)
    : null;
  const totalBiayaAwal =
    hasilEstimasi && biayaInstalasiIdr !== null ? hasilEstimasi.total + biayaInstalasiIdr : null;
  const instalasiBerbayar = biayaInstalasiIdr !== null && biayaInstalasiIdr > 0;
  const biayaAddonSesudahGratis = (hasilEstimasi?.slugAddonGratisTerdeteksi ?? [])
    .filter((slug) => petaDurasiAddonGratis.has(slug))
    .reduce((jumlah, slug) => {
      const addon = [...daftarAddonPerangkat, ...daftarAddonOtt].find((item) => item.slug === slug);
      return addon
        ? jumlah + hitungHargaDenganPpn(addon.hargaBulananIdr, addon.hargaTermasukPpn)
        : jumlah;
    }, 0);
  const totalSesudahMasaGratis =
    hasilEstimasi && biayaAddonSesudahGratis > 0
      ? hasilEstimasi.total + biayaAddonSesudahGratis
      : null;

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
    const barisAddon = hasilEstimasi.addonBerbayar.map(
      (addon) =>
        `- Add-on ${formatNamaAddonDariSlug(addon.slug, petaNamaAddon)}: ${formatRupiah(hitungHargaDenganPpn(addon.hargaBulananIdr, addon.hargaTermasukPpn))}${periodeTotal} termasuk PPN 11%`
    );
    const barisGratis = hasilEstimasi.slugAddonGratisTerdeteksi.map(
      (slug) =>
        `- Add-on ${formatNamaAddonDariSlug(slug, petaNamaAddon)}: Rp0 (${petaDurasiAddonGratis.has(slug) ? `gratis ${petaDurasiAddonGratis.get(slug)}, ` : ""}sudah termasuk paket)`
    );
    const adaDurasiGratis = hasilEstimasi.slugAddonGratisTerdeteksi.some((slug) =>
      petaDurasiAddonGratis.has(slug)
    );
    const labelInstalasi = ambilLabelBiayaInstalasi(paketTerpilihEstimator);
    const rincian = [
      `${pembuka} ${namaPaket}.`,
      "Rincian dari estimator:",
      `- Paket: ${formatRupiah(hitungHargaDenganPpn(paketTerpilihEstimator.hargaBulananIdr, paketTerpilihEstimator.hargaTermasukPpn))}${periodeTotal} termasuk PPN 11%`,
      ...barisAddon,
      ...barisGratis,
      ...(adaDurasiGratis
        ? [
            "- Catatan: add-on gratis berlaku selama durasi di atas; setelah masa gratis berakhir, biaya add-on mohon dikonfirmasi Sales.",
          ]
        : []),
      `- Subtotal sebelum PPN: ${formatRupiah(hasilEstimasi.subtotal)}`,
      `- PPN 11%: ${formatRupiah(hasilEstimasi.ppn)}`,
      `- Total${periodeTotal} termasuk PPN 11%: ${formatRupiah(hasilEstimasi.total)}`,
      ...(labelInstalasi ? [`- Biaya instalasi (sekali bayar): ${labelInstalasi}`] : []),
      ...(totalBiayaAwal !== null
        ? [
            `- Total biaya awal (bulan pertama + instalasi): ${formatRupiah(totalBiayaAwal)}${instalasiBerbayar ? " (estimasi; status PPN biaya instalasi belum tercantum, mohon konfirmasi)" : ""}`,
          ]
        : []),
      ...(totalSesudahMasaGratis !== null
        ? [
            `- Estimasi total sesudah masa gratis add-on berakhir: ${formatRupiah(totalSesudahMasaGratis)}${periodeTotal} termasuk PPN 11%`,
          ]
        : []),
      "- Biaya administrasi: mohon konfirmasi bila berlaku.",
    ].join("\n");
    return buatTautanWa(nomorWaSales, rincian);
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

  const labelKategoriAktif =
    DAFTAR_TAB_KATEGORI.find((tab) => tab.nilai === kategoriAktif)?.label ?? "Semua Rumah";
  const konteksSubTabKatalog =
    kategoriAktif === "internet_streaming" && subTabAktif !== "Semua Streaming"
      ? ` ${subTabAktif}`
      : "";
  const konteksPaketKatalog =
    kategoriAktif === "business"
      ? "paket Business"
      : segmenFilter === "apartemen"
        ? kategoriAktif === "semua"
          ? "paket internet apartemen"
          : `paket ${labelKategoriAktif}${konteksSubTabKatalog} untuk apartemen`
        : kategoriAktif === "semua"
          ? "paket internet rumah"
          : `paket ${labelKategoriAktif}${konteksSubTabKatalog}`;
  const tautanWaKatalog = buatTautanWa(
    nomorWaSales,
    `Halo Sales MyRepublic, saya bingung memilih ${konteksPaketKatalog}. Bantu pilihkan paket yang cocok untuk saya.`
  );

  const judulSegmenAktif =
    segmenFilter === "apartemen" ? "Paket Internet Apartemen" : "Paket Internet Residensial";

  const jumlahPerKategori = useMemo(() => {
    const hasil = new Map<FilterKategori, number>();
    hasil.set("semua", daftarPaket.filter((item) => item.kategori !== "business").length);
    for (const tab of DAFTAR_TAB_KATEGORI) {
      if (tab.nilai !== "semua") {
        hasil.set(tab.nilai, daftarPaket.filter((item) => item.kategori === tab.nilai).length);
      }
    }
    return hasil;
  }, [daftarPaket]);

  function pilihPaketUntukEstimator(slug: string) {
    setPaketEstimatorSlug(slug);
    const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById("rincian-tagihan")
      ?.scrollIntoView?.({ behavior: kurangiGerak ? "auto" : "smooth", block: "start" });
    document.getElementById("judul-estimator")?.focus({ preventScroll: true });
  }

  function buatTautanWaKartu(paket: PaketPublik): string | undefined {
    if (addonDipilihSlugs.length === 0) return undefined;
    if (paketTerpilihEstimator?.slug === paket.slug) return tautanWaEstimator ?? undefined;
    const ringkasanKartu = hitungRingkasanAddonDanTagihan(
      paket,
      daftarAddonPerangkat,
      daftarAddonOtt,
      addonDipilihSlugs
    );
    const namaBerbayar = ringkasanKartu.addonBerbayarSlugs.map((slug) =>
      formatNamaAddonDariSlug(slug, petaNamaAddon)
    );
    const namaGratis = [...ringkasanKartu.setAddonGratisTerdeteksi].map((slug) => {
      const durasi = ringkasanKartu.petaDurasiAddonGratis.get(slug);
      return `${formatNamaAddonDariSlug(slug, petaNamaAddon)}${durasi ? ` gratis ${durasi}` : " gratis termasuk paket"}`;
    });
    if (namaBerbayar.length === 0 && namaGratis.length === 0) return undefined;
    const bagianAddon = [
      ...(namaBerbayar.length > 0 ? [`add-on berbayar ${namaBerbayar.join(", ")}`] : []),
      ...(namaGratis.length > 0 ? [`add-on ${namaGratis.join(", ")}`] : []),
    ].join(" dan ");
    return (
      buatTautanWa(
        nomorWaSales,
        `Halo Sales MyRepublic, saya ingin berlangganan paket ${formatNamaPaketLengkap(paket)} dengan ${bagianAddon}. Mohon rincian totalnya.`
      ) ?? undefined
    );
  }

  const nexusPanduan = daftarPaket.find(
    (item) => item.kategori === "internet_only" && item.nama === "Nexus"
  );
  const primePanduan = daftarPaket.find(
    (item) => item.kategori === "internet_only" && item.nama === "Prime"
  );
  const panduanAktivitas: ReadonlyArray<{
    label: string;
    keterangan: string;
    kecepatan: FilterKecepatan;
  }> = [
    {
      label: "Pemakaian ringan",
      keterangan: "Chat, browsing, dan streaming sesekali. Mulai dari Neo atau Velo.",
      kecepatan: "semua",
    },
    {
      label: "Keluarga & streaming",
      keterangan: `Beberapa perangkat aktif bersamaan${nexusPanduan?.idealPerangkat ? `. Nexus ${formatKecepatan(nexusPanduan.kecepatanMbps)} cocok untuk ${nexusPanduan.idealPerangkat}` : ""}.`,
      kecepatan: "250",
    },
    {
      label: "Banyak perangkat",
      keterangan: `Rumah ramai atau kerja dari rumah${primePanduan?.idealPerangkat ? `. Prime ${formatKecepatan(primePanduan.kecepatanMbps)} cocok untuk ${primePanduan.idealPerangkat}` : ""}.`,
      kecepatan: "500",
    },
  ];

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
            className={styles["tombol-sekunder"]}
          >
            Lihat Paket Business
          </button>
        </div>
      ) : null}

      <CtaWa href={tautanWaKatalog} className={styles["cta-katalog-sales"]}>
        <MessageCircle size={18} aria-hidden="true" />
        <span>Bingung pilih paket? Chat Sales, dibantu pilihkan</span>
      </CtaWa>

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
                  <span>{`${tab.label} (${jumlahPerKategori.get(tab.nilai) ?? 0})`}</span>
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

        {kategoriAktif !== "business" ? (
          <div
            className={styles["panduan-aktivitas"]}
            role="group"
            aria-label="Panduan memilih paket berdasarkan aktivitas"
          >
            {panduanAktivitas.map((panduan) => (
              <button
                key={panduan.label}
                type="button"
                aria-pressed={
                  kecepatanFilter === panduan.kecepatan && kategoriAktif === "internet_only"
                }
                onClick={() => {
                  setKategoriAktif("internet_only");
                  setSegmenFilter("semua");
                  setKecepatanFilter(panduan.kecepatan);
                }}
                className={styles["kartu-panduan"]}
              >
                <span className={styles["judul-panduan"]}>{panduan.label}</span>
                <span className={styles["keterangan-panduan"]}>{panduan.keterangan}</span>
              </button>
            ))}
          </div>
        ) : null}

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
          <button type="button" onClick={resetSemuaFilter} className={styles["tombol-reset"]}>
            Reset Filter
          </button>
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
                lencanaTambahan={
                  paket.kategori === "internet_only" &&
                  paket.nama === "Nexus" &&
                  paket.kecepatanMbps === 300
                    ? "Paling seimbang"
                    : null
                }
                terpilihEstimator={paketTerpilihEstimator?.slug === paket.slug}
                onPilihEstimator={pilihPaketUntukEstimator}
                tautanWaKustom={buatTautanWaKartu(paket)}
              />
            ))}
          </div>
        )}

        {totalHalamanKatalog > 1 ? (
          <nav aria-label="Halaman katalog paket" className={styles["navigasi-halaman"]}>
            <button
              type="button"
              disabled={halamanAktif <= 1}
              onClick={() => pindahHalaman(halamanAktif - 1)}
              className={styles["tombol-sekunder"]}
            >
              Sebelumnya
            </button>
            <span aria-live="polite">
              Halaman {halamanAktif} dari {totalHalamanKatalog}
            </span>
            <button
              type="button"
              disabled={halamanAktif >= totalHalamanKatalog}
              onClick={() => pindahHalaman(halamanAktif + 1)}
              className={styles["tombol-sekunder"]}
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
          <h2 id="judul-estimator" tabIndex={-1} className={styles["judul-estimator"]}>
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
                  {kategoriAktif === "semua"
                    ? "Pilih Paket Rumah"
                    : `Pilih Paket ${labelKategoriAktif}${konteksSubTabKatalog}`}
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
                  {ambilLabelBiayaInstalasi(paketTerpilihEstimator) ? (
                    <p className={styles["catatan-estimator"]}>
                      Biaya instalasi (sekali bayar):{" "}
                      {ambilLabelBiayaInstalasi(paketTerpilihEstimator)}. Biaya administrasi
                      dikonfirmasi Sales bila berlaku.
                    </p>
                  ) : null}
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
                    {ambilLabelBiayaInstalasi(paketTerpilihEstimator) ? (
                      <div className={styles["baris-rincian"]}>
                        <dt>Biaya instalasi (sekali bayar, di luar total bulanan)</dt>
                        <dd className={styles["nilai-rincian"]}>
                          {ambilLabelBiayaInstalasi(paketTerpilihEstimator)}
                        </dd>
                      </div>
                    ) : null}
                    {totalBiayaAwal !== null ? (
                      <div className={styles["baris-rincian"]}>
                        <dt>
                          Total biaya awal (bulan pertama + instalasi)
                          {instalasiBerbayar ? (
                            <span className={styles["label-gratis-struk"]}>
                              {" "}
                              status PPN biaya instalasi belum tercantum
                            </span>
                          ) : null}
                        </dt>
                        <dd className={styles["nilai-rincian"]}>{formatRupiah(totalBiayaAwal)}</dd>
                      </div>
                    ) : null}
                    {totalSesudahMasaGratis !== null ? (
                      <div className={styles["baris-rincian"]}>
                        <dt>Estimasi total sesudah masa gratis add-on berakhir</dt>
                        <dd className={styles["nilai-rincian"]}>
                          {formatRupiah(totalSesudahMasaGratis)}
                        </dd>
                      </div>
                    ) : null}
                    <div className={styles["baris-rincian"]}>
                      <dt>Biaya administrasi</dt>
                      <dd className={styles["nilai-rincian"]}>Dikonfirmasi Sales bila berlaku</dd>
                    </div>
                  </dl>
                  {hasilEstimasi.slugAddonGratisTerdeteksi.length > 0 ? (
                    <p className={styles["catatan-estimator"]}>
                      Add-on bertanda Gratis sudah termasuk bundel paket ini, jadi tidak ditagih
                      lagi sebagai add-on berbayar.
                      {petaDurasiAddonGratis.size > 0
                        ? " Setelah masa gratis berakhir, biaya add-on dikonfirmasi Sales."
                        : ""}
                    </p>
                  ) : null}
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
                    Kirim Rincian via WhatsApp
                  </CtaWa>
                </>
              ) : null}
            </aside>
          </div>
        ) : null}
      </section>

      {paketTerpilihEstimator && hasilEstimasi ? (
        <div
          className={styles["bar-ringkasan-mobile"]}
          role="region"
          aria-label="Ringkasan paket terpilih"
        >
          <div>
            <span className={styles["label-bar-mobile"]}>
              {formatNamaPaketLengkap(paketTerpilihEstimator)}
            </span>
            <strong>
              {paketTerpilihEstimator.hargaBulananIdr === null
                ? "Hubungi Sales"
                : `${formatRupiah(totalBiayaAwal ?? hasilEstimasi.total)}${totalBiayaAwal !== null ? (instalasiBerbayar ? " estimasi biaya awal" : " biaya awal") : hasilEstimasi.labelPeriode === "Total/30 hari" ? "/30 hari" : "/bulan"}`}
            </strong>
            {totalBiayaAwal !== null && instalasiBerbayar ? (
              <span className={styles["label-bar-mobile"]}>
                Status PPN instalasi belum tercantum
              </span>
            ) : null}
          </div>
          <CtaWa
            href={tautanWaEstimator}
            target="_blank"
            rel="noopener noreferrer"
            className={styles["cta-bar-mobile"]}
          >
            Kirim via WhatsApp
          </CtaWa>
        </div>
      ) : null}
    </div>
  );
}
