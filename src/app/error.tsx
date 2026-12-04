"use client";

import { Button } from "@/components/ui/button";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="blueprint-grid flex min-h-dvh items-center justify-center px-5">
      <div className="max-w-md text-center">
        <h1 className="font-display text-3xl font-semibold tracking-[-0.03em]">
          This page didn&apos;t load
        </h1>
        <p className="mt-3 text-muted-foreground">
          Something went wrong on our side. Try again in a moment.
        </p>
        <Button className="mt-8" onClick={reset}>
          Try again
        </Button>
      </div>
    </main>
  );
}
