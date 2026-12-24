import { cleanup, render } from "@testing-library/react";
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
  });

  it("harus eager prioritas rendah banner tetangga dan poster berlabel di belakang gambar", () => {
    const { container } = render(
      <GambarKonten
        gambarUrl="https://example.com/tetangga.jpg"
        alt="Banner tetangga"
        judul="Banner tetangga"
        kategori="banner"
        labelKategori="Promo Pilihan"
        rasio="banner"
        muatSegera
      />
    );
    const gambar = container.querySelector("img");
    expect(gambar?.getAttribute("loading")).toBe("eager");
    expect(gambar?.getAttribute("fetchpriority")).toBe("low");
    expect(container.textContent).toContain("Banner tetangga");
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
});
