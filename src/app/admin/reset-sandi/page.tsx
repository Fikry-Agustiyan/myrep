import type { Metadata } from "next";
import Link from "next/link";
import { FormResetSandi } from "@/components/admin/form-reset-sandi";
import { LogoMyRepublic } from "@/components/header-publik/logo-myrepublic";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Reset Kata Sandi Admin | MyRepublic Indonesia",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ResetSandiAdminPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background px-4 py-6 text-foreground">
      <LogoMyRepublic />

      <Card className="w-full max-w-[440px] gap-5 py-7">
        <CardHeader className="px-7">
          <CardTitle>
            <h1 id="judul-reset-sandi-admin" className="text-2xl leading-tight font-bold">
              Reset Kata Sandi
            </h1>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-7">
          <FormResetSandi />
        </CardContent>
      </Card>

      <Button asChild variant="ghost">
        <Link href="/">Kembali ke Beranda</Link>
      </Button>
    </main>
  );
}
