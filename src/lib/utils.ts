export type NilaiKelas = string | false | null | undefined;

const UKURAN_TEKS = new Set([
  "text-xs",
  "text-sm",
  "text-base",
  "text-lg",
  "text-xl",
  "text-2xl",
  "text-3xl",
  "text-4xl",
  "text-5xl",
]);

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
  "hover:bg-",
  "hover:text-",
  "h-",
  "w-",
];

export function cn(...nilai: NilaiKelas[]): string {
  const kelas = nilai.filter(Boolean).join(" ").split(/\s+/).filter(Boolean);
  return kelas
    .filter((item, indeks) => {
      if (UKURAN_TEKS.has(item)) {
        return !kelas.slice(indeks + 1).some((lain) => UKURAN_TEKS.has(lain));
      }
      const grup = GRUP_KONFLIK.find((awalan) => item.startsWith(awalan));
      if (!grup) return kelas.lastIndexOf(item) === indeks;
      return !kelas.slice(indeks + 1).some((lain) => lain.startsWith(grup));
    })
    .join(" ");
}
