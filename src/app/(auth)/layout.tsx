import { Logo } from "@/components/brand/logo";
import { WireframeSketch } from "@/components/brand/wireframe-sketch";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Logo />
        <main className="flex flex-1 items-center justify-center py-10">{children}</main>
      </div>
      <aside className="blueprint-grid relative hidden flex-col justify-between border-l bg-sheet p-12 lg:flex">
        <div className="mx-auto w-full max-w-lg flex-1 content-center">
          <WireframeSketch />
        </div>
        <p className="mx-auto max-w-lg font-display text-2xl font-medium leading-snug tracking-[-0.02em]">
          Describe the app you have in mind. Vero writes it, runs it and hands you the
          code.
        </p>
      </aside>
    </div>
  );
}
