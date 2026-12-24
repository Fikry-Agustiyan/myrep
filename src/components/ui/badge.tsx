import {
  cloneElement,
  isValidElement,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

export type VarianLencana = "default" | "secondary" | "outline" | "destructive";

const KELAS_VARIAN: Record<VarianLencana, string> = {
  default: "border-transparent bg-primary text-primary-foreground",
  secondary: "border-transparent bg-secondary text-secondary-foreground",
  outline: "border-border bg-background text-foreground",
  destructive: "border-transparent bg-destructive text-destructive-foreground",
};

export function badgeVariants({
  variant = "default",
  className,
}: {
  variant?: VarianLencana;
  className?: string;
} = {}): string {
  return cn(
    "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap [&_svg]:pointer-events-none [&_svg]:size-3",
    KELAS_VARIAN[variant],
    className
  );
}

export interface PropsLencana extends HTMLAttributes<HTMLSpanElement> {
  variant?: VarianLencana;
  asChild?: boolean;
  children?: ReactNode;
}

export function Badge({
  variant = "default",
  asChild = false,
  className,
  children,
  ...props
}: PropsLencana) {
  const kelas = badgeVariants({ variant, className });

  if (asChild && isValidElement(children)) {
    const anak = children as ReactElement<{ className?: string }>;
    return cloneElement(anak, { className: cn(kelas, anak.props.className) });
  }

  return (
    <span data-slot="badge" className={kelas} {...props}>
      {children}
    </span>
  );
}
