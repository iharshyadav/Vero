import Link from "next/link";

import { cn } from "@/lib/utils";

/** The Vero mark: a drafting square with a V ruled across it. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("size-7 shrink-0", className)}
    >
      <rect width="32" height="32" rx="8" className="fill-cobalt" />
      <path
        d="M8.5 9.5 16 23l7.5-13.5"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-primary-foreground"
      />
      <circle cx="23.5" cy="9.5" r="2" className="fill-marker" />
    </svg>
  );
}

export function Logo({
  className,
  href = "/",
}: {
  className?: string;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-2.5 rounded-md font-display text-[1.35rem] font-semibold tracking-[-0.03em] text-ink",
        className
      )}
    >
      <LogoMark />
      <span>Vero</span>
    </Link>
  );
}
