import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormLoginAdmin } from "@/components/admin/form-login-admin";
import { LogoMyRepublic } from "@/components/header-publik/logo-myrepublic";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { validasiNextAdmin } from "@/lib/validasi/url-dan-formulir";

export const metadata: Metadata = {
  title: "Masuk Admin | MyRepublic Indonesia",
  robots: {
    index: false,
    follow: false,
  },
};

type SearchParamsLogin = Promise<{
  next?: string;
}>;

async function KontenLoginAdmin({ searchParams }: { searchParams: SearchParamsLogin }) {
  const params = await searchParams;
  const nextAman = validasiNextAdmin(params.next);
  return <FormLoginAdmin nextPath={nextAman} />;
}

export default function LoginAdminPage({ searchParams }: { searchParams: SearchParamsLogin }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background px-4 py-6 text-foreground">
      <LogoMyRepublic />

      <Card className="w-full max-w-[440px] gap-5 py-7">
        <CardHeader className="px-7">
          <CardTitle>
            <h1 id="judul-login-admin" className="text-2xl leading-tight font-bold">
              Masuk Admin
            </h1>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-7">
          <Suspense
            fallback={
              <div
                role="status"
                aria-live="polite"
                className="rounded-lg bg-muted px-6 py-6 text-center text-sm text-muted-foreground"
              >
                Memuat halaman masuk...
              </div>
            }
          >
            <KontenLoginAdmin searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>

      <Button asChild variant="ghost">
        <Link href="/">Kembali ke Beranda</Link>
      </Button>
    </main>
  );
}
