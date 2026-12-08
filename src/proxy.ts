import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getEnvPublik } from "@/lib/env-publik";
import { validasiNextAdmin } from "@/lib/validasi/url-dan-formulir";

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

export async function proxy(request: NextRequest) {
  let respons = NextResponse.next({
    request,
  });

  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } = getEnvPublik();

  const supabase = createServerClient(
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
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
            respons.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  if (path === "/admin/login") {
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
  matcher: ["/admin/:path*"],
};
