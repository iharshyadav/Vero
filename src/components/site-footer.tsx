import Link from "next/link";

import { LogoMark } from "@/components/brand/logo";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <LogoMark className="size-6" />
          <span>Vero builds working web apps from plain English.</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <Link href="/#how-it-works" className="hover:text-ink">
            How it works
          </Link>
          <Link href="/pricing" className="hover:text-ink">
            Pricing
          </Link>
          <Link href="/sign-in" className="hover:text-ink">
            Sign in
          </Link>
          <span>© {new Date().getFullYear()} Vero</span>
        </nav>
      </div>
    </footer>
  );
}
