import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToastAdmin } from "@/components/admin/toast-admin";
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

describe("Toast admin dan CTA WhatsApp", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("harus memakai teks ink dan ikon error berbeda dari sukses", () => {
    const css = readFileSync(
      resolve(process.cwd(), "src/components/admin/toast-admin.module.css"),
      "utf8"
    );
    expect(css).toMatch(/\.pesan-toast \{[^}]*color: var\(--base-ink\)/);
    expect(css).toMatch(/\.tombol-tutup \{[^}]*color: var\(--base-ink\)/);
    expect(css).toMatch(/\.ikon-error \{[^}]*color: var\(--error-500\)/);
    expect(css).toMatch(/\.ikon-sukses \{[^}]*color: var\(--success-500\)/);
  });

  it("harus tidak menutup sendiri toast error sampai ditutup manual", () => {
    vi.useFakeTimers();
    const onTutup = vi.fn();
    render(
      <ToastAdmin
        toast={{ id: "1", pesan: "Gagal menyimpan.", varian: "error" }}
        onTutup={onTutup}
      />
    );
    expect(screen.getByText("Gagal menyimpan.").closest('[role="alert"]')).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(60000);
    });
    expect(onTutup).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Tutup notifikasi" }));
    expect(onTutup).toHaveBeenCalledTimes(1);
  });

  it("harus menahan auto-dismiss toast sukses selama tombol tutup berfokus", () => {
    vi.useFakeTimers();
    const onTutup = vi.fn();
    render(
      <ToastAdmin toast={{ id: "1", pesan: "Berhasil.", varian: "sukses" }} onTutup={onTutup} />
    );
    const tombolTutup = screen.getByRole("button", { name: "Tutup notifikasi" });
    fireEvent.focus(tombolTutup);
    act(() => {
      vi.advanceTimersByTime(60000);
    });
    expect(onTutup).not.toHaveBeenCalled();
    fireEvent.blur(tombolTutup);
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(onTutup).toHaveBeenCalledTimes(1);
  });

  it("harus membuka CTA WhatsApp di tab baru dengan rel aman secara bawaan", () => {
    render(<CtaWa href="https://wa.me/6281234567890">Hubungi Sales</CtaWa>);
    const tautan = screen.getByRole("link", { name: "Hubungi Sales" });
    expect(tautan.getAttribute("target")).toBe("_blank");
    expect(tautan.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("harus menghormati target dan rel eksplisit pada CTA WhatsApp", () => {
    render(
      <CtaWa href="https://wa.me/6281234567890" target="_self" rel="nofollow">
        Hubungi Sales
      </CtaWa>
    );
    const tautan = screen.getByRole("link", { name: "Hubungi Sales" });
    expect(tautan.getAttribute("target")).toBe("_self");
    expect(tautan.getAttribute("rel")).toBe("nofollow");
  });
});
