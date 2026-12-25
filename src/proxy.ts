import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { adminUser, paket, promo } from "@/db/schema";
import { getDb } from "@/lib/drizzle";
import { getEnvPublik } from "@/lib/env-publik";
import { amankanOpsiCookie } from "@/lib/supabase/opsi-cookie";
import { PANJANG_MAKSIMAL_SLUG, REGEX_SLUG } from "@/lib/validasi/slug";
import { validasiNextAdmin } from "@/lib/validasi/url-dan-formulir";

const BATAS_WAKTU_CEK_SLUG_MS = 3_000;
const MASA_CACHE_SLUG_MS = 45_000;

type HimpunanSlugTerbit = Record<"promo" | "paket", ReadonlySet<string>>;

let cacheSlugTerbit: { slug: HimpunanSlugTerbit; berlakuSampai: number } | null = null;
let janjiRefreshSlugTerbit: Promise<HimpunanSlugTerbit | null> | null = null;
let cobaRefreshSlugLagiPada = 0;
let nomorRefreshSlugTerbaru = 0;

async function muatSlugTerbit(nomorRefresh: number): Promise<HimpunanSlugTerbit | null> {
  try {
    const db = getDb();
    const [barisPromo, barisPaket] = await Promise.all([
      db.select({ slug: promo.slug }).from(promo).where(eq(promo.sudahTerbit, true)),
      db.select({ slug: paket.slug }).from(paket).where(eq(paket.sudahTerbit, true)),
    ]);
    const slug: HimpunanSlugTerbit = {
      promo: new Set(barisPromo.map((baris) => baris.slug)),
      paket: new Set(barisPaket.map((baris) => baris.slug)),
    };
    if (nomorRefresh === nomorRefreshSlugTerbaru) {
      cacheSlugTerbit = { slug, berlakuSampai: Date.now() + MASA_CACHE_SLUG_MS };
    }
    return slug;
  } catch {
    if (nomorRefresh === nomorRefreshSlugTerbaru) {
      cobaRefreshSlugLagiPada = Date.now() + MASA_CACHE_SLUG_MS;
    }
    return null;
  }
}

async function ambilSlugTerbit(): Promise<HimpunanSlugTerbit | null> {
  if (cacheSlugTerbit && cacheSlugTerbit.berlakuSampai > Date.now()) {
    return cacheSlugTerbit.slug;
  }
  if (cobaRefreshSlugLagiPada > Date.now()) {
    return cacheSlugTerbit?.slug ?? null;
  }
  if (!janjiRefreshSlugTerbit) {
    nomorRefreshSlugTerbaru += 1;
    const janjiRefresh = muatSlugTerbit(nomorRefreshSlugTerbaru);
    janjiRefreshSlugTerbit = janjiRefresh;
    void janjiRefresh.finally(() => {
      if (janjiRefreshSlugTerbit === janjiRefresh) {
        janjiRefreshSlugTerbit = null;
      }
    });
  }
  const janjiRefresh = janjiRefreshSlugTerbit;
  let pengaturWaktu: ReturnType<typeof setTimeout> | undefined;
  try {
    const hasil = await Promise.race([
      janjiRefresh,
      new Promise<null>((selesai) => {
        pengaturWaktu = setTimeout(() => {
          if (janjiRefreshSlugTerbit === janjiRefresh) {
            janjiRefreshSlugTerbit = null;
            nomorRefreshSlugTerbaru += 1;
            cobaRefreshSlugLagiPada = Date.now() + MASA_CACHE_SLUG_MS;
          }
          selesai(null);
        }, BATAS_WAKTU_CEK_SLUG_MS);
      }),
    ]);
    return hasil ?? cacheSlugTerbit?.slug ?? null;
  } finally {
    clearTimeout(pengaturWaktu);
  }
}

function buatRedirectDenganCookie(
  tujuan: string,
  requestUrl: string,
  respons: NextResponse
): NextResponse {
  const responsRedirect = NextResponse.redirect(new URL(tujuan, requestUrl));
  respons.cookies.getAll().forEach((cookie) => {
    responsRedirect.cookies.set(cookie);
  });
  return responsRedirect;
}

async function slugDetailTidakDitemukan(path: string): Promise<boolean> {
  const cocok = path.match(/^\/(promo|paket)\/([^/]+)$/);
  if (!cocok) {
    return false;
  }

  let slug: string;
  try {
    slug = decodeURIComponent(cocok[2]);
  } catch {
    return true;
  }

  if (slug.length > PANJANG_MAKSIMAL_SLUG || !REGEX_SLUG.test(slug)) {
    return true;
  }

  const slugTerbit = await ambilSlugTerbit();
  return slugTerbit !== null && !slugTerbit[cocok[1] as "promo" | "paket"].has(slug);
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (!path.startsWith("/admin")) {
    if (await slugDetailTidakDitemukan(path)) {
      return NextResponse.rewrite(new URL("/tidak-ditemukan", request.url));
    }
    return NextResponse.next({ request });
  }

  let respons = NextResponse.next({
    request,
  });

  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } = getEnvPublik();

  const supabase = createServerClient(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookieOptions: amankanOpsiCookie(),
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        respons = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          respons.cookies.set(name, value, amankanOpsiCookie(options));
        });
      },
    },
  });

  let user = null;
  try {
    const hasil = await supabase.auth.getUser();
    user = hasil.data.user;
  } catch {
    user = null;
  }

  if (path === "/admin/reset-sandi") {
    return respons;
  }

  if (path === "/admin/login") {
    if (user) {
      let terdaftar = false;
      try {
        const [baris] = await getDb()
          .select({ id: adminUser.id })
          .from(adminUser)
          .where(eq(adminUser.id, user.id))
          .limit(1);
        terdaftar = Boolean(baris);
      } catch {
        terdaftar = false;
      }
      if (terdaftar) {
        return buatRedirectDenganCookie(
          validasiNextAdmin(request.nextUrl.searchParams.get("next")),
          request.url,
          respons
        );
      }
    }
    const nextMentah = request.nextUrl.searchParams.get("next");
    if (nextMentah !== null) {
      const nextAman = validasiNextAdmin(nextMentah);
      if (nextMentah !== nextAman) {
        return buatRedirectDenganCookie(
          `/admin/login?next=${encodeURIComponent(nextAman)}`,
          request.url,
          respons
        );
      }
    }
  } else if (!user) {
    const tujuanAman = validasiNextAdmin(path);
    return buatRedirectDenganCookie(
      `/admin/login?next=${encodeURIComponent(tujuanAman)}`,
      request.url,
      respons
    );
  }

  return respons;
}

export const config = {
  matcher: ["/admin/:path*", "/promo/:slug", "/paket/:slug"],
};
