import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PesanErrorField } from "@/components/formulir/elemen-formulir";
import { CtaWa } from "@/components/whatsapp/cta-wa";
import { buatResponsError, KODE_ERROR } from "@/lib/validasi/kode-error";
import { rekomendasiPaketKuis } from "@/lib/validasi/kuis-paket";
import { isTautanTujuanBannerValid } from "@/lib/validasi/url-dan-formulir";

describe("Perbaikan audit menyeluruh", () => {
  it("harus menolak tujuan banner eksternal termasuk situs asli", () => {
    expect(isTautanTujuanBannerValid("https://www.myrepublic.co.id/roketinteman")).toBe(false);
    expect(isTautanTujuanBannerValid("https://contoh.com/promo")).toBe(false);
    expect(isTautanTujuanBannerValid("/promo")).toBe(true);
    expect(isTautanTujuanBannerValid("/bantuan")).toBe(true);
  });

  it("harus menampilkan pesan error manusia tanpa kode mentah", () => {
    render(
      <PesanErrorField id="error-uji" error={buatResponsError(KODE_ERROR.EMAIL_TIDAK_VALID)} />
    );
    expect(screen.getByRole("alert").textContent).toContain("Format email tidak valid");
    expect(screen.getByRole("alert").textContent).not.toContain("EMAIL_TIDAK_VALID");
  });

  it("harus menandai CTA WhatsApp nonaktif agar hover dimatikan", () => {
    render(
      <CtaWa href={null} className="tombol">
        Hubungi Sales
      </CtaWa>
    );
    const elemen = screen.getByText("Hubungi Sales");
    expect(elemen.getAttribute("aria-disabled")).toBe("true");
    expect(elemen.getAttribute("data-cta-wa-nonaktif")).toBe("true");
    expect(elemen.tagName).toBe("SPAN");
  });

  it("harus memberi label PPN kuis sesuai status harga paket", () => {
    const hasil = rekomendasiPaketKuis(
      [
        {
          slug: "paket-ppn",
          nama: "Paket PPN",
          kategori: "internet_only",
          subTab: null,
          kecepatanMbps: 100,
          hargaBulananIdr: 277500,
          hargaTermasukPpn: true,
          maksPerangkat: null,
          sudahTerbit: true,
          sumberSekunder: false,
        },
      ],
      { jumlahPerangkat: 2, aktivitas: "wfh", anggaranMaksIdr: 250000 }
    );
    expect(hasil).toHaveLength(1);
    expect(hasil[0].alasan).toContain("sudah termasuk PPN");
    expect(hasil[0].alasan).not.toContain("sebelum PPN");
  });
});
