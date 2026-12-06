import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[hsl(var(--sidebar))] text-sidebar-foreground">
      <header className="flex h-16 items-center justify-between border-b border-white/10 px-6">
        <div className="flex items-center gap-2">
          <span aria-hidden className="grid size-7 place-items-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
            S
          </span>
          <span className="text-sm font-semibold">Sellora AI</span>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="text-sidebar-foreground hover:bg-white/10">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/register">Get started</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto flex max-w-3xl flex-1 flex-col justify-center gap-6 px-6 py-16">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-sidebar-muted">
          Business management platform
        </p>
        <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Less switching. More doing.
        </h1>
        <p className="max-w-xl text-base text-sidebar-muted">
          One workspace for your marketing, conversations, sales and operations. Turn on only the
          modules you need, then let the AI Command Center chain them together.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/register">
              Create a workspace <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-white/20 bg-transparent text-sidebar-foreground hover:bg-white/10">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </main>

      <footer className="border-t border-white/10 px-6 py-5 text-xs text-sidebar-muted">
        Sellora AI · every module works on its own, and together when you want them to.
      </footer>
    </div>
  );
}
