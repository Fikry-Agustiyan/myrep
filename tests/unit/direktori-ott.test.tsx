import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DirektoriChannelTv } from "@/components/channel/direktori-channel-tv";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { RailOtt } from "@/components/rail/rail-ott";

describe("direktori OTT dan channel TV", () => {
  afterEach(cleanup);

  it("harus menampilkan judul tanpa inisial ketika gambar konten kosong", () => {
    const { container } = render(
      <GambarKonten
        gambarUrl={null}
        alt="Vidio Platinum"
        judul="Vidio Platinum"
        kategori="ott"
        labelKategori="Platform OTT"
        rasio="poster"
      />
    );

    expect(screen.getByText("Platform OTT")).toBeTruthy();
    expect(screen.getByText("Vidio Platinum")).toBeTruthy();
    expect(container.textContent).not.toContain("VP");
  });

  it("harus memberi nama aksesibel pada wrapper poster tanpa menyembunyikannya ketika gambar kosong", () => {
    const { container } = render(
      <GambarKonten
        gambarUrl={null}
        alt="Vidio Platinum"
        judul="Vidio Platinum"
        kategori="ott"
        labelKategori="Platform OTT"
        sublabel="  platform ott  "
        rasio="poster"
      />
    );
    const poster = screen.getByRole("img", { name: "Vidio Platinum" });
    expect(poster.getAttribute("aria-hidden")).toBeNull();
    expect(poster.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0);
    expect(container.textContent).toBe("Platform OTTVidio Platinum");
  });

  it("harus menampilkan nomor channel ketika gambar channel kosong", () => {
    render(
      <GambarKonten
        gambarUrl={null}
        alt="Channel 560 Indosiar"
        judul="Indosiar"
        kategori="channel"
        labelKategori="Channel TV"
        nomorChannel={560}
      />
    );

    expect(screen.getByText("560")).toBeTruthy();
    expect(screen.getByText("Indosiar")).toBeTruthy();
  });

  it("harus memakai jumlah OTT terbit pada judul rail ketika dirender", () => {
    render(
      <RailOtt
        daftarOtt={[
          { id: "1", slug: "vidio", nama: "Vidio", tipe: "ott", gambarUrl: null },
          { id: "2", slug: "viu", nama: "Viu", tipe: "ott", gambarUrl: null },
        ]}
      />
    );

    expect(screen.getByRole("heading", { level: 2, name: "2 Platform Streaming" })).toBeTruthy();
    expect(screen.queryByText(/145 channel/)).toBeNull();
  });

  it("harus menyaring channel berdasarkan nama dan kelompok nomor ketika dicari", () => {
    render(
      <DirektoriChannelTv
        daftarChannel={[
          { id: "1", nomor: 560, nama: "Indosiar", gambarUrl: null },
          { id: "2", nomor: 808, nama: "Indosiar HD", gambarUrl: null },
          { id: "3", nomor: 101, nama: "HBO", gambarUrl: null },
        ]}
      />
    );

    fireEvent.change(screen.getByLabelText("Cari Nama atau Nomor Channel TV"), {
      target: { value: "indosiar" },
    });
    expect(screen.getByText("Menampilkan 2 dari 3 channel TV")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "500-599" }));
    expect(screen.getByText("Menampilkan 1 dari 3 channel TV")).toBeTruthy();
    expect(screen.getByText("Ch. 560")).toBeTruthy();
    expect(screen.queryByText("Ch. 808")).toBeNull();
  });

  it("harus menampilkan sublabel fallback ketika sublabel diberikan", () => {
    render(
      <GambarKonten
        gambarUrl={null}
        alt="Promo Desember"
        judul="Promo Desember"
        sublabel="Sampai 31 Desember"
        kategori="promo"
        labelKategori="Promo"
      />
    );
    expect(screen.getByText("Sampai 31 Desember")).toBeTruthy();
  });

  it("harus memakai jumlah nol dan satu pada judul rail ketika data kosong atau tunggal", () => {
    const { rerender } = render(<RailOtt daftarOtt={[]} />);
    expect(screen.getByRole("heading", { level: 2, name: "0 Platform Streaming" })).toBeTruthy();
    rerender(
      <RailOtt
        daftarOtt={[{ id: "1", slug: "vidio", nama: "Vidio", tipe: "ott", gambarUrl: null }]}
      />
    );
    expect(screen.getByRole("heading", { level: 2, name: "1 Platform Streaming" })).toBeTruthy();
  });

  it("harus mengisi fallback dan membuang teks duplikat ketika judul label sublabel sama atau kosong", () => {
    const { container, rerender } = render(
      <GambarKonten
        gambarUrl={null}
        alt="  "
        judul="  "
        sublabel="Platform OTT"
        kategori="ott"
        labelKategori="Platform OTT"
        rasio="poster"
      />
    );
    expect(screen.getByRole("img", { name: "Platform OTT" })).toBeTruthy();
    expect(container.querySelectorAll("span")).toHaveLength(1);
    expect(container.textContent).toBe("Platform OTT");

    rerender(
      <GambarKonten
        gambarUrl={null}
        alt=""
        judul=""
        kategori="ott"
        labelKategori=""
        rasio="poster"
      />
    );
    expect(screen.getByRole("img", { name: "MyRepublic" })).toBeTruthy();
    expect(container.textContent).toBe("MyRepublic");
  });

  it("harus menyembunyikan tautan sendiri dan nama duplikat ketika rail tampil di halaman channel", () => {
    const { container } = render(
      <RailOtt
        daftarOtt={[{ id: "1", slug: "vidio", nama: "Vidio", tipe: "ott", gambarUrl: null }]}
        tampilkanTautanLihatSemua={false}
      />
    );
    expect(screen.queryByRole("link", { name: /Lihat Semua Channel/ })).toBeNull();
    expect(container.querySelector('a[href="/channel-ott"]')).toBeNull();
    expect(screen.getByRole("heading", { level: 3, name: "Vidio" }).className).toBe("sr-only");
    expect(screen.getByRole("img", { name: "Vidio" })).toBeTruthy();
  });

  it("harus mencari nomor mengumumkan status dan mereset ketika hasil kosong", () => {
    const { container } = render(
      <DirektoriChannelTv
        daftarChannel={[
          { id: "1", nomor: 560, nama: "Indosiar", gambarUrl: null },
          { id: "2", nomor: 101, nama: "HBO", gambarUrl: null },
        ]}
      />
    );
    const input = screen.getByLabelText("Cari Nama atau Nomor Channel TV");
    fireEvent.change(input, { target: { value: "560" } });
    expect(screen.getByText("Menampilkan 1 dari 2 channel TV")).toBeTruthy();
    expect(container.querySelector('[aria-live="polite"]')?.textContent).toContain(
      "Menampilkan 1 dari 2 channel TV"
    );
    fireEvent.change(input, { target: { value: "tidak-ada" } });
    expect(screen.getByText("Channel TV tidak ditemukan")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reset Filter" }));
    expect(screen.getByText("Menampilkan 2 dari 2 channel TV")).toBeTruthy();
    expect((input as HTMLInputElement).value).toBe("");
  });

  it("harus menampilkan fallback bernama aksesibel ketika url gambar tidak valid", () => {
    const { container, rerender } = render(
      <GambarKonten
        gambarUrl="http://example.com/vidio.jpg"
        alt="Vidio Platinum"
        judul="Vidio Platinum"
        kategori="ott"
        labelKategori="Platform OTT"
        rasio="poster"
      />
    );
    expect(screen.getByRole("img", { name: "Vidio Platinum" })).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();

    rerender(
      <GambarKonten
        gambarUrl="javascript:alert(1)"
        alt="Vidio Platinum"
        judul="Vidio Platinum"
        kategori="ott"
        labelKategori="Platform OTT"
        rasio="poster"
      />
    );
    expect(screen.getByRole("img", { name: "Vidio Platinum" })).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();
  });

  it("harus beralih ke fallback bernama aksesibel ketika gambar gagal dimuat", () => {
    const { container } = render(
      <GambarKonten
        gambarUrl="https://example.com/vidio.jpg"
        alt="Vidio Platinum"
        judul="Vidio Platinum"
        kategori="ott"
        labelKategori="Platform OTT"
        rasio="poster"
      />
    );
    const gambar = container.querySelector("img");
    expect(gambar).toBeTruthy();
    fireEvent.error(gambar as HTMLImageElement);
    expect(screen.getByRole("img", { name: "Vidio Platinum" })).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("Platform OTT")).toBeTruthy();
  });
});
