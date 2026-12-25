"use client";

import { IsiError } from "@/components/error/isi-error";

export default function ErrorPublik(props: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return <IsiError {...props} />;
}
