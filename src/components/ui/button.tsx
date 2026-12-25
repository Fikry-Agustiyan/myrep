import {
  cloneElement,
  isValidElement,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

export type VarianTombol = "default" | "secondary" | "outline" | "ghost" | "link" | "destructive";
export type UkuranTombol = "default" | "sm" | "lg" | "icon";

const KELAS_DASAR =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-semibold whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

const KELAS_VARIAN: Record<VarianTombol, string> = {
  default: "bg-primary text-primary-foreground hover:bg-[var(--primary-hover)]",
  secondary:
    "bg-secondary text-secondary-foreground hover:bg-[var(--primary-tint-kuat)] hover:text-primary",
  outline: "border border-primary bg-background text-primary hover:bg-secondary",
  ghost: "text-primary hover:bg-secondary",
  link: "text-primary underline-offset-4 hover:text-[var(--primary-hover)] hover:underline",
  destructive: "bg-destructive text-destructive-foreground hover:bg-[#912018]",
};

const KELAS_UKURAN: Record<UkuranTombol, string> = {
  default: "h-11 px-4 py-2",
  sm: "h-10 rounded-md px-3",
  lg: "h-12 rounded-md px-6 text-base",
  icon: "size-11",
};

export function buttonVariants({
  variant = "default",
  size = "default",
  className,
}: {
  variant?: VarianTombol;
  size?: UkuranTombol;
  className?: string;
} = {}): string {
  return cn(KELAS_DASAR, KELAS_VARIAN[variant], KELAS_UKURAN[size], className);
}

export interface PropsTombol extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: VarianTombol;
  size?: UkuranTombol;
  asChild?: boolean;
  children?: ReactNode;
}

export function Button({
  variant = "default",
  size = "default",
  asChild = false,
  className,
  type = "button",
  children,
  ...props
}: PropsTombol) {
  const kelas = buttonVariants({ variant, size, className });

  if (asChild && isValidElement(children)) {
    const anak = children as ReactElement<{ className?: string }>;
    return cloneElement(anak, { className: cn(kelas, anak.props.className) });
  }

  return (
    <button type={type} data-slot="button" className={kelas} {...props}>
      {children}
    </button>
  );
}
