import type { Metadata } from "next";
import { Suspense } from "react";
import { HeaderHalamanPublik } from "@/components/formulir/elemen-formulir";
import { FormDaftarMultiStep } from "@/components/formulir/form-daftar-multi-step";
import {
  ambilAddonOttTerbit,
  ambilAddonPerangkatTerbit,
  ambilKontakSalesAktif,
  ambilPaketTerbit,
} from "@/lib/katalog/ambil-konten-terbit";
import type {
  AddonOttPublik,
  AddonPerangkatPublik,
  KontakSalesPublik,
  PaketPublik,
} from "@/lib/katalog/cakupan-lokasi";
import styles from "./daftar-page.module.css";

export const metadata: Metadata = {
  title: "Daftar Layanan Internet MyRepublic | MyRepublic Indonesia",
  description:
    "Lengkapi formulir pendaftaran layanan internet fiber MyRepublic atau konsultasi Sales resmi melalui WhatsApp dengan transparansi PPN 11% dan UU PDP.",
  openGraph: {
    title: "Daftar Layanan Internet MyRepublic | MyRepublic Indonesia",
    description:
      "Formulir pendaftaran resmi layanan internet MyRepublic Indonesia via WhatsApp.",
    locale: "id_ID",
    type: "website",
  },
};

type SearchParamsDaftar = Promise<{
  paket?: string;
  addon?: string;
  mode?: string;
  lokasi?: string;
}>;

async function KontenDaftar({
  searchParams,
  daftarPaket,
  daftarAddonPerangkat,
  daftarAddonOtt,
  kontakSales,
}: {
  searchParams: SearchParamsDaftar;
  daftarPaket: PaketPublik[];
  daftarAddonPerangkat: AddonPerangkatPublik[];
  daftarAddonOtt: AddonOttPublik[];
  kontakSales: KontakSalesPublik;
}) {
  const params = await searchParams;
  const modeHubungiSales = params.mode === "hubungi-sales";
  const kunci = [
    params.paket ?? "",
    params.addon ?? "",
    params.mode ?? "",
    params.lokasi ?? "",
  ].join("|");

  return (
    <FormDaftarMultiStep
      key={kunci}
      daftarPaket={daftarPaket}
      daftarAddonPerangkat={daftarAddonPerangkat}
      daftarAddonOtt={daftarAddonOtt}
      kontakSales={kontakSales}
      paketAwal={params.paket}
      addonAwal={params.addon}
      modeHubungiSales={modeHubungiSales}
      lokasiAwal={params.lokasi}
    />
  );
}

export default async function DaftarPage({
  searchParams,
}: {
  searchParams: SearchParamsDaftar;
}) {
  const [daftarPaket, daftarAddonPerangkat, daftarAddonOtt, kontakSales] =
    await Promise.all([
      ambilPaketTerbit(),
      ambilAddonPerangkatTerbit(),
      ambilAddonOttTerbit(),
      ambilKontakSalesAktif(),
    ]);

  return (
    <div className={styles["halaman-daftar"]}>
      <HeaderHalamanPublik
        labelBreadcrumb="Daftar"
        judul="Pendaftaran Layanan MyRepublic"
        deskripsi="Isi 3 langkah singkat untuk menyiapkan detail langganan dan menghubungi Sales resmi MyRepublic Indonesia melalui WhatsApp."
        varian="gelap"
      />

      <Suspense
        fallback={
          <div className={styles["skeleton-konten"]} role="status" aria-live="polite">
            Memuat formulir pendaftaran MyRepublic...
          </div>
        }
      >
        <KontenDaftar
          searchParams={searchParams}
          daftarPaket={daftarPaket}
          daftarAddonPerangkat={daftarAddonPerangkat}
          daftarAddonOtt={daftarAddonOtt}
          kontakSales={kontakSales}
        />
      </Suspense>
    </div>
  );
}
