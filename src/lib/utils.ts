export type NilaiKelas = string | false | null | undefined;

export function cn(...nilai: NilaiKelas[]): string {
  return nilai.filter(Boolean).join(" ");
}
