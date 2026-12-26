import type { AnchorHTMLAttributes, ReactNode } from "react";

interface PropsCtaWa extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string | null;
  children: ReactNode;
}

export function CtaWa({
  href,
  children,
  className,
  target = "_blank",
  rel = "noopener noreferrer",
  ...props
}: PropsCtaWa) {
  if (!href) {
    return (
      <span
        role="link"
        aria-disabled="true"
        data-cta-wa-nonaktif="true"
        className={className}
        aria-label={props["aria-label"]}
      >
        {children}
      </span>
    );
  }
  return (
    <a href={href} className={className} target={target} rel={rel} {...props}>
      {children}
    </a>
  );
}
