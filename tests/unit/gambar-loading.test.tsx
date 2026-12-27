import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { GambarLogo } from "@/components/gambar-konten/gambar-logo";
import { GambarResmi } from "@/components/gambar-resmi/gambar-resmi";
import { LogoMyRepublic } from "@/components/header-publik/logo-myrepublic";

describe("pemuatan gambar layar pertama", () => {
  afterEach(cleanup);

  it("harus eager hanya banner prioritas dan logo header", () => {
    const { container } = render(
      <>
        <LogoMyRepublic />
        <LogoMyRepublic loading="lazy" />
        <GambarKonten
          gambarUrl="https://example.com/banner.jpg"
          alt="Banner utama"
          judul="Banner utama"
          kategori="banner"
          labelKategori="Banner"
          rasio="banner"
          prioritas
        />
      </>
    );
    const gambar = [...container.querySelectorAll("img")];
    expect(gambar).toHaveLength(3);
    expect(gambar.map((item) => item.getAttribute("loading"))).toEqual(["eager", "lazy", "eager"]);
    expect(gambar[2].getAttribute("fetchpriority")).toBe("high");
    expect(gambar[2].getAttribute("decoding")).toBe("async");
    expect(gambar[2].style.opacity).toBe("");
    expect(container.textContent).not.toContain("Banner utama");
  });

  it("harus eager prioritas rendah banner aktif tanpa poster dan tanpa opacity", () => {
    const { container } = render(
      <GambarKonten
        gambarUrl="https://example.com/tetangga.jpg"
        alt="Banner aktif"
        judul="Banner aktif"
        kategori="banner"
        labelKategori="Promo Pilihan"
        rasio="banner"
        muatSegera
      />
    );
    const gambar = container.querySelector("img");
    expect(gambar?.getAttribute("loading")).toBe("eager");
    expect(gambar?.getAttribute("fetchpriority")).toBe("low");
    expect(gambar?.style.opacity).toBe("");
    expect(container.textContent).not.toContain("Banner aktif");
  });

  it("harus lazy thumbnail promo ott channel dan badge di bawah layar pertama", () => {
    const { container } = render(
      <>
        <GambarKonten
          gambarUrl="https://example.com/promo.jpg"
          alt="Promo"
          judul="Promo"
          kategori="promo"
          labelKategori="Promo"
        />
        <GambarKonten
          gambarUrl="https://example.com/ott.jpg"
          alt="OTT"
          judul="OTT"
          kategori="ott"
          labelKategori="Platform OTT"
        />
        <GambarLogo
          gambarUrl="https://example.com/channel.jpg"
          alt="Channel"
          judul="Channel"
          labelKategori="Channel TV"
        />
        <GambarResmi
          src="/images/badge/app-store.webp"
          alt="App Store"
          width={160}
          height={48}
          loading="lazy"
        />
      </>
    );
    const gambar = [...container.querySelectorAll("img")];
    expect(gambar).toHaveLength(4);
    expect(gambar.every((item) => item.getAttribute("loading") === "lazy")).toBe(true);
    expect(gambar.slice(0, 3).every((item) => item.getAttribute("fetchpriority") === "low")).toBe(
      true
    );
  });
  it("harus menampilkan poster sampai gambar selesai didekode", async () => {
    const { container } = render(
      <GambarKonten
        gambarUrl="https://example.com/promo-400.jpg"
        alt="Promo 400 Mbps"
        judul="Bebas Buffering 400 Mbps"
        kategori="promo"
        labelKategori="Promo"
      />
    );
    const gambar = container.querySelector("img");
    expect(container.textContent).toContain("Bebas Buffering 400 Mbps");
    expect(gambar?.style.opacity).toBe("0");
    if (gambar) {
      gambar.decode = () => Promise.resolve();
      fireEvent.load(gambar);
    }
    await waitFor(() => expect(gambar?.style.opacity).toBe("1"));
    expect(container.textContent).not.toContain("Bebas Buffering 400 Mbps");
  });

  it("fallback sapi memakai urlCadangan lokal lalu reset saat gambarUrl berubah", () => {
    const props = {
      alt: "AFN",
      judul: "AFN",
      kategori: "channel" as const,
      labelKategori: "Channel TV",
    };
    const { container, rerender } = render(
      <GambarKonten
        {...props}
        gambarUrl="https://sapi.myrepublic.net.id/uploads/150_AFN_a8b588b9c5.png"
      />
    );
    const gambar = container.querySelector("img");
    expect(gambar).toBeTruthy();
    if (gambar) fireEvent.error(gambar);
    expect(decodeURIComponent(container.querySelector("img")?.getAttribute("src") ?? "")).toContain(
      "/images/channel/afn.webp"
    );

    rerender(
      <GambarKonten
        {...props}
        alt="AXN"
        judul="AXN"
        gambarUrl="https://sapi.myrepublic.net.id/uploads/Asset_50_9597c1bc17.png"
      />
    );
    const srcBaru = decodeURIComponent(container.querySelector("img")?.getAttribute("src") ?? "");
    expect(srcBaru).toContain("Asset_50_9597c1bc17.png");
    expect(srcBaru).not.toContain("afn.webp");
  });

  it("sapi tanpa cadangan lokal langsung poster dan pulih saat gambarUrl berubah", () => {
    const props = {
      alt: "Promo Sapi",
      judul: "Promo Sapi",
      kategori: "promo" as const,
      labelKategori: "Promo",
    };
    const { container, rerender } = render(
      <GambarKonten
        {...props}
        gambarUrl="https://sapi.myrepublic.net.id/uploads/tidak-ada-cadangan.jpg"
      />
    );
    const gambar = container.querySelector("img");
    if (gambar) fireEvent.error(gambar);
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("Promo Sapi");

    rerender(<GambarKonten {...props} gambarUrl="https://example.com/promo-baru.jpg" />);
    expect(container.querySelector("img")?.getAttribute("src")).toContain("promo-baru.jpg");
  });

  it("harus tanpa content-visibility pada kartu channel", () => {
    const css = readFileSync(
      resolve(process.cwd(), "src/components/channel/direktori-channel-tv.module.css"),
      "utf8"
    );
    expect(css).not.toContain("content-visibility");
    expect(css).not.toContain("contain-intrinsic-size");
  });
  it("harus menaruh kontrol banner mobile di bawah artwork", () => {
    const css = readFileSync(
      resolve(process.cwd(), "src/components/banner-beranda/carousel-banner-beranda.module.css"),
      "utf8"
    );
    expect(css).toContain("padding: 0 0 48px");
    const tsx = readFileSync(
      resolve(process.cwd(), "src/components/banner-beranda/carousel-banner-penuh.tsx"),
      "utf8"
    );
    expect(tsx).toContain("bottom-0.5 left-0");
    expect(tsx).toContain("right-14 bottom-0.5");
    expect(tsx).not.toContain("top-[calc(50%-24px)]");
    expect(css).not.toContain("opacity: 0.72");
    expect(css).not.toContain("transition: opacity");
  });

  it("kualitas gambar banner termasuk daftar yang diizinkan konfigurasi gambar", () => {
    const konfigurasi = readFileSync(resolve(process.cwd(), "next.config.ts"), "utf8");
    const daftarKualitas = konfigurasi
      .match(/qualities:\s*\[([^\]]+)\]/)?.[1]
      .split(",")
      .map((nilai) => Number(nilai.trim()));
    expect(daftarKualitas?.length).toBeGreaterThan(0);

    for (const berkas of [
      "src/components/banner-beranda/carousel-banner-beranda.tsx",
      "src/components/banner-beranda/carousel-banner-penuh.tsx",
    ]) {
      const tsx = readFileSync(resolve(process.cwd(), berkas), "utf8");
      const kualitas = [...tsx.matchAll(/kualitas=\{(\d+)\}/g)].map((cocok) => Number(cocok[1]));
      expect(kualitas.length).toBeGreaterThan(0);
      for (const nilai of kualitas) {
        expect(daftarKualitas).toContain(nilai);
      }
      expect(tsx).toContain("sizes={UKURAN_GAMBAR_BANNER}");
    }
  });
});
