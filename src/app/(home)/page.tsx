import Link from "next/link";
import { currentUser } from "@clerk/nextjs/server";

import { WireframeSketch } from "@/components/brand/wireframe-sketch";
import { Button } from "@/components/ui/button";
import { FREE_CREDITS } from "@/lib/usage";
import { RenewReminder } from "@/modules/billing/ui/renew-reminder";
import { ProjectForm } from "@/modules/home/ui/components/project-form";
import { ProjectsList } from "@/modules/home/ui/components/projects-list";

const STEPS = [
  {
    title: "Describe the app",
    body: "Say what it's for, what's on the page and how it should behave. Plain sentences work; so does a list of features.",
  },
  {
    title: "Vero builds it in a sandbox",
    body: "An agent writes a Next.js app with Tailwind and shadcn/ui, installs the packages it needs and runs it in an isolated cloud sandbox.",
  },
  {
    title: "Try it, then ask for changes",
    body: "Click through the live preview, read every file, and reply with what to change. Each reply produces a new version you can go back to.",
  },
];

const OUTPUTS = [
  {
    title: "A live preview",
    body: "A running app at its own URL, not a screenshot. Forms submit, state updates, modals open.",
  },
  {
    title: "All of the source",
    body: "Browse the file tree, read the code with highlighting and copy any file into your own project.",
  },
  {
    title: "Every version",
    body: "Your conversation keeps each build, so you can compare versions or go back to one that worked.",
  },
];

function Workspace({ firstName }: { firstName: string | null }) {
  return (
    <>
      <section className="blueprint-grid border-b">
        <div className="mx-auto w-full max-w-3xl px-5 pb-14 pt-14 sm:px-8 sm:pt-20">
          <div className="mb-8 empty:hidden">
            <RenewReminder />
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-[-0.035em] text-balance sm:text-5xl">
            {firstName ? `What should we build, ${firstName}?` : "What should we build?"}
          </h1>
          <p className="mt-3 text-muted-foreground">
            Describe an app, a page or a component. You can refine it after the first build.
          </p>
          <div className="mt-8">
            <ProjectForm />
          </div>
        </div>
      </section>
      <div className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8">
        <ProjectsList />
      </div>
    </>
  );
}

function Marketing() {
  return (
    <>
      <section className="blueprint-grid relative overflow-hidden border-b">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-24">
          <div>
            <h1 className="font-display text-5xl font-semibold leading-[0.98] tracking-[-0.045em] text-balance sm:text-6xl lg:text-7xl">
              Describe it.
              <br />
              Vero builds it.
            </h1>
            <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-muted-foreground">
              Write what you want in plain English. Vero writes a working Next.js app in a
              live sandbox, so you can click through it, read the code and ask for changes.
            </p>
            <div className="mt-9 max-w-xl">
              <ProjectForm />
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="rounded-2xl border bg-sheet p-4 shadow-composer">
              <WireframeSketch />
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-20 border-b">
        <div className="mx-auto grid w-full max-w-6xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_2fr] lg:py-28">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
              From a sentence to a running app
            </h2>
            <p className="mt-4 max-w-sm text-muted-foreground">
              A first build usually takes a few minutes. Changes after that are quicker.
            </p>
          </div>
          <ol className="grid gap-10 sm:grid-cols-3 sm:gap-8">
            {STEPS.map((step, index) => (
              <li key={step.title} className="border-t-2 border-ink pt-5">
                <span className="font-display text-4xl font-semibold text-cobalt tabular-nums">
                  {index + 1}
                </span>
                <h3 className="mt-4 font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-b bg-sheet">
        <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-24">
          <h2 className="max-w-xl font-display text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            What you get with every build
          </h2>
          <dl className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-3">
            {OUTPUTS.map((item) => (
              <div key={item.title}>
                <dt className="font-semibold">{item.title}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="blueprint-grid">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-6 px-5 py-20 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em]">
              {FREE_CREDITS} builds a month, free.
            </h2>
            <p className="mt-2 text-muted-foreground">
              No card needed. Upgrade when you need more.
            </p>
          </div>
          <div className="flex gap-3">
            <Button asChild size="lg">
              <Link href="/sign-up">Start building</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="bg-sheet">
              <Link href="/pricing">Compare plans</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

export default async function HomePage() {
  const user = await currentUser();
  return user ? <Workspace firstName={user.firstName} /> : <Marketing />;
}
