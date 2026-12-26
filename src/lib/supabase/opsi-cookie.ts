import type { CookieOptions } from "@supabase/ssr";

export function amankanOpsiCookie(options?: CookieOptions): CookieOptions {
  return {
    ...options,
    secure: process.env.NODE_ENV === "production" ? true : options?.secure,
  };
}
