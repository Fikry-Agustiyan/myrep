import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import { vi } from "vitest";

export type BarisPalsu = Record<string, unknown>;

function namaKolomKeCamel(nama: string): string {
  return nama.replace(/_([a-z])/g, (_, huruf: string) => huruf.toUpperCase());
}

function ambilPasanganKondisi(kondisi: unknown): Array<[string, unknown]> {
  const pasangan: Array<[string, unknown]> = [];
  let kolomTerakhir: string | null = null;

  function jalan(nilai: unknown): void {
    if (typeof nilai !== "object" || nilai === null) {
      return;
    }
    const rekaman = nilai as Record<string, unknown>;
    if (Array.isArray(rekaman.queryChunks)) {
      for (const chunk of rekaman.queryChunks) {
        jalan(chunk);
      }
      return;
    }
    if (typeof rekaman.name === "string" && "columnType" in rekaman) {
      kolomTerakhir = namaKolomKeCamel(rekaman.name);
      return;
    }
    if ("brand" in rekaman && "value" in rekaman && kolomTerakhir) {
      pasangan.push([kolomTerakhir, rekaman.value]);
      kolomTerakhir = null;
    }
  }

  jalan(kondisi);
  return pasangan;
}

export interface DbPalsu {
  tabel: Map<string, BarisPalsu[]>;
  kunciTerakhir: string | null;
  db: Record<string, unknown>;
  jalankanTransaksi: (kerja: (tx: Record<string, unknown>) => Promise<unknown>) => Promise<unknown>;
}

export function buatDbPalsu(awal: Record<string, BarisPalsu[]> = {}): DbPalsu {
  const tabel = new Map<string, BarisPalsu[]>(
    Object.entries(awal).map(([nama, baris]) => [nama, baris.map((item) => ({ ...item }))])
  );
  let penghitungId = 0;
  const keadaan: DbPalsu = {
    tabel,
    kunciTerakhir: null,
    db: {},
    jalankanTransaksi: async (kerja) => kerja(keadaan.db),
  };

  function barisTabel(nama: string): BarisPalsu[] {
    if (!tabel.has(nama)) {
      tabel.set(nama, []);
    }
    return tabel.get(nama) as BarisPalsu[];
  }

  function saring(nama: string, kondisi: unknown): BarisPalsu[] {
    const pasangan = ambilPasanganKondisi(kondisi);
    return barisTabel(nama).filter((baris) =>
      pasangan.every(([kolom, nilai]) => baris[kolom] === nilai)
    );
  }

  function proyeksikan(
    baris: BarisPalsu[],
    kolom: Record<string, { name: string }> | undefined
  ): BarisPalsu[] {
    if (!kolom) {
      return baris.map((item) => ({ ...item }));
    }
    return baris.map((item) => {
      const hasil: BarisPalsu = {};
      for (const [kunci, definisi] of Object.entries(kolom)) {
        hasil[kunci] = item[namaKolomKeCamel(definisi.name)];
      }
      return hasil;
    });
  }

  function periksaSlugGanda(nama: string, slug: unknown, kecualiId?: unknown): void {
    if (
      typeof slug === "string" &&
      barisTabel(nama).some((baris) => baris.slug === slug && baris.id !== kecualiId)
    ) {
      throw Object.assign(new Error("duplicate key"), { code: "23505" });
    }
  }

  const db: Record<string, unknown> = {
    select: vi.fn((kolom?: Record<string, { name: string }>) => ({
      from: (tabelRef: PgTable) => {
        const nama = getTableConfig(tabelRef).name;
        let kondisi: unknown;
        let batas: number | undefined;
        let terurut = false;
        const rantai: Record<string, unknown> = {
          where: (kondisiBaru: unknown) => {
            kondisi = kondisiBaru;
            return rantai;
          },
          orderBy: () => {
            terurut = true;
            return rantai;
          },
          for: (mode: string) => {
            keadaan.kunciTerakhir = mode;
            return rantai;
          },
          limit: (jumlah: number) => {
            batas = jumlah;
            return rantai;
          },
          then: (selesai: (nilai: BarisPalsu[]) => unknown, gagal: (error: unknown) => unknown) => {
            const tersaring = saring(nama, kondisi);
            if (terurut) {
              tersaring.sort(
                (a, b) =>
                  Number(a.urutan ?? 0) - Number(b.urutan ?? 0) ||
                  String(a.slug ?? "").localeCompare(String(b.slug ?? ""))
              );
            }
            const hasil = proyeksikan(tersaring, kolom).slice(0, batas);
            return Promise.resolve(hasil).then(selesai, gagal);
          },
        };
        return rantai;
      },
    })),
    insert: vi.fn((tabelRef: PgTable) => {
      const nama = getTableConfig(tabelRef).name;
      return {
        values: (nilai: BarisPalsu) => ({
          returning: async (kolom?: Record<string, { name: string }>) => {
            periksaSlugGanda(nama, nilai.slug);
            penghitungId += 1;
            const baris: BarisPalsu = {
              id: `00000000-0000-4000-8000-${String(penghitungId).padStart(12, "0")}`,
              ...nilai,
            };
            barisTabel(nama).push(baris);
            return proyeksikan([baris], kolom);
          },
        }),
      };
    }),
    update: vi.fn((tabelRef: PgTable) => {
      const nama = getTableConfig(tabelRef).name;
      return {
        set: (nilai: BarisPalsu) => ({
          where: (kondisi: unknown) => ({
            returning: async (kolom?: Record<string, { name: string }>) => {
              const target = saring(nama, kondisi);
              for (const baris of target) {
                periksaSlugGanda(nama, nilai.slug ?? baris.slug, baris.id);
              }
              for (const baris of target) {
                Object.assign(baris, nilai);
              }
              return proyeksikan(target, kolom);
            },
            then: (
              selesai: (nilai: BarisPalsu[]) => unknown,
              gagal: (error: unknown) => unknown
            ) => {
              const target = saring(nama, kondisi);
              for (const baris of target) {
                Object.assign(baris, nilai);
              }
              return Promise.resolve(proyeksikan(target, undefined)).then(selesai, gagal);
            },
          }),
        }),
      };
    }),
    delete: vi.fn((tabelRef: PgTable) => {
      const nama = getTableConfig(tabelRef).name;
      return {
        where: (kondisi: unknown) => ({
          returning: async (kolom?: Record<string, { name: string }>) => {
            const target = saring(nama, kondisi);
            tabel.set(
              nama,
              barisTabel(nama).filter((baris) => !target.includes(baris))
            );
            return proyeksikan(target, kolom);
          },
        }),
      };
    }),
  };

  keadaan.db = db;
  return keadaan;
}
