"use client";

import { IsiError } from "@/components/error/isi-error";

export default function HalamanError(props: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return <IsiError {...props} />;
}
