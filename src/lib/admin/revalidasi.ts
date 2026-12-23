import "server-only";
import { revalidatePath, updateTag } from "next/cache";
import {
  PETA_REVALIDASI_TAG,
  ambilTagTerkait,
  ambilTargetRevalidasi,
  type TagRevalidasi,
  type TargetRevalidasiPath,
} from "@/lib/validasi/revalidasi-peta";

export { PETA_REVALIDASI_TAG, ambilTagTerkait, ambilTargetRevalidasi };
export type { TagRevalidasi, TargetRevalidasiPath };

export function revalidasiEntitas(tag: TagRevalidasi): void {
  for (const tagTerkait of ambilTagTerkait(tag)) {
    updateTag(tagTerkait);
  }
  const daftarTarget = ambilTargetRevalidasi(tag);
  for (const target of daftarTarget) {
    if (target.type) {
      revalidatePath(target.path, target.type);
    } else {
      revalidatePath(target.path);
    }
  }
}
