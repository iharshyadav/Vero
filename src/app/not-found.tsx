import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="blueprint-grid flex min-h-dvh flex-col">
      <div className="px-5 py-6 sm:px-8">
        <Logo />
      </div>
      <main className="flex flex-1 items-center justify-center px-5 pb-24">
        <div className="max-w-md text-center">
          <p className="font-display text-7xl font-semibold tracking-[-0.05em] text-cobalt">404</p>
          <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight">
            There&apos;s no page at this address
          </h1>
          <p className="mt-2 text-muted-foreground">Check the link, or start from the home page.</p>
          <Button asChild className="mt-8">
            <Link href="/">Go to home page</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
