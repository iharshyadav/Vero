"use client";

import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function ProjectError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const notFound = /not found/i.test(error.message);

  return (
    <div className="blueprint-grid flex min-h-dvh flex-col">
      <div className="px-5 py-6 sm:px-8">
        <Logo />
      </div>
      <main className="flex flex-1 items-center justify-center px-5 pb-24">
        <div className="max-w-md text-center">
          <h1 className="font-display text-3xl font-semibold tracking-[-0.03em]">
            {notFound ? "This project isn't available" : "This project didn't load"}
          </h1>
          <p className="mt-3 text-muted-foreground">
            {notFound
              ? "It may have been deleted, or it belongs to a different account."
              : "Something went wrong while loading it. Try again, or go back to your projects."}
          </p>
          <div className="mt-8 flex justify-center gap-3">
            {!notFound && <Button onClick={reset}>Try again</Button>}
            <Button asChild variant={notFound ? "default" : "outline"} className="bg-sheet">
              <Link href="/">All projects</Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
