export type NilaiKelas = string | false | null | undefined;

const GRUP_KONFLIK = [
  "px-",
  "py-",
  "pt-",
  "pb-",
  "pl-",
  "pr-",
  "p-",
  "mx-",
  "my-",
  "m-",
  "gap-",
  "rounded-",
  "bg-",
  "text-",
  "h-",
  "w-",
];

export function cn(...nilai: NilaiKelas[]): string {
  const kelas = nilai.filter(Boolean).join(" ").split(/\s+/).filter(Boolean);
  return kelas
    .filter((item, indeks) => {
      const grup = GRUP_KONFLIK.find((awalan) => item.startsWith(awalan));
      if (!grup) return kelas.lastIndexOf(item) === indeks;
      return !kelas.slice(indeks + 1).some((lain) => lain.startsWith(grup));
    })
    .join(" ");
}
