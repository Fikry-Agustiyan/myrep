import { NextRequest, NextResponse } from "next/server";
import { cariLokasiCakupan } from "@/lib/katalog/ambil-konten-terbit";
import { KODE_ERROR, buatResponsError } from "@/lib/validasi/kode-error";
import { skemaQueryCekLokasi } from "@/lib/validasi/url-dan-formulir";

export async function GET(request: NextRequest) {
  const mentah = request.nextUrl.searchParams.get("q") ?? "";
  const parsed = skemaQueryCekLokasi.safeParse(mentah);

  if (!parsed.success) {
    const kode =
      mentah.trim().length === 0
        ? KODE_ERROR.LOKASI_WAJIB_DIISI
        : KODE_ERROR.LOKASI_TERLALU_PANJANG;
    return NextResponse.json(buatResponsError(kode), { status: 400 });
  }

  try {
    const hasil = await cariLokasiCakupan(parsed.data);
    return NextResponse.json(hasil, { status: 200 });
  } catch {
    console.error(
      JSON.stringify({
        waktu: new Date().toISOString(),
        kode: KODE_ERROR.KESALAHAN_SERVER,
        rute: "/api/cek-lokasi",
      })
    );
    return NextResponse.json(buatResponsError(KODE_ERROR.KESALAHAN_SERVER), { status: 500 });
  }
}
