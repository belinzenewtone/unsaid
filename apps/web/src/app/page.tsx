import Link from 'next/link';
import { ArrowRight, ShieldCheck, MessageCircleHeart, Sparkles, BookHeart } from 'lucide-react';

export default function LandingPage() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <BackgroundOrb />
      <header className="container flex h-16 items-center">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-text-inverse">
            <span className="text-sm font-semibold">U</span>
          </span>
          <span className="text-[15px] font-semibold tracking-tight">unsaid</span>
        </Link>
        <nav className="ml-auto flex items-center gap-2">
          <Link href="/about" className="text-sm text-text-muted hover:text-text">About</Link>
          <Link href="/login" className="text-sm text-text-muted hover:text-text">Sign in</Link>
          <Link
            href="/signup"
            className="inline-flex h-10 items-center gap-1.5 rounded-2xl bg-brand px-4 text-sm font-medium text-text-inverse hover:bg-brand-soft"
          >
            Enter anonymously
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </nav>
      </header>

      <section className="container relative pt-16 pb-24 sm:pt-24 sm:pb-32">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-[12px] text-text-muted shadow-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-hopeful" />
            Private account, anonymous identity
          </span>
          <h1 className="mt-6 text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-text sm:text-6xl">
            Say what you can&rsquo;t
            <br />
            <span className="text-text-muted">say anywhere else.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-base text-text-muted sm:text-lg">
            No followers. No public identity. A quiet, human space to share what you&rsquo;re feeling —
            and to find someone who feels it too.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="inline-flex h-12 items-center gap-2 rounded-2xl bg-brand px-6 text-[15px] font-medium text-text-inverse shadow-sm hover:bg-brand-soft"
            >
              Enter anonymously
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/explore"
              className="inline-flex h-12 items-center gap-2 rounded-2xl border border-border bg-surface px-6 text-[15px] font-medium text-text hover:bg-surface-muted"
            >
              Read what people feel
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-20 grid max-w-4xl gap-4 sm:grid-cols-3">
          <FeatureCard
            icon={<MessageCircleHeart className="h-5 w-5" />}
            title="Real reactions"
            body="No likes. No hearts. Use words: I hear you, you’re not alone, I’ve felt this too."
          />
          <FeatureCard
            icon={<Sparkles className="h-5 w-5" />}
            title="Anonymous matching"
            body="Find someone feeling something similar right now. Start a private conversation."
          />
          <FeatureCard
            icon={<BookHeart className="h-5 w-5" />}
            title="Private journal"
            body="A space that stays yours. No public feed. No metrics. Just your words."
          />
        </div>
      </section>

      <section className="container pb-24">
        <div className="mx-auto max-w-3xl">
          <p className="text-center text-[12px] uppercase tracking-widest text-text-subtle">
            ───── or explore what people feel ─────
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <RoomPeek emoji="🌧" title="Heavy" />
            <RoomPeek emoji="💔" title="Heartbroken" />
            <RoomPeek emoji="🌱" title="Hope" />
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-surface">
        <div className="container flex flex-col items-center justify-between gap-3 py-6 sm:flex-row">
          <p className="text-[13px] text-text-muted">
            <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
            Your real identity is never shown. Posts are reviewed for safety.
          </p>
          <p className="text-[12px] text-text-subtle">© {new Date().getFullYear()} Unsaid</p>
        </div>
      </footer>
    </main>
  );
}

function FeatureCard({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-surface-muted text-text">
        {icon}
      </div>
      <h3 className="text-[15px] font-semibold text-text">{title}</h3>
      <p className="mt-1 text-sm text-text-muted text-pretty">{body}</p>
    </div>
  );
}

function RoomPeek({ emoji, title }: { emoji: string; title: string }) {
  return (
    <Link
      href="/explore"
      className="group flex items-center justify-between rounded-2xl border border-border bg-surface px-5 py-4 transition-shadow hover:shadow-md"
    >
      <div className="flex items-center gap-3">
        <span className="text-2xl">{emoji}</span>
        <span className="text-[15px] font-medium text-text">{title}</span>
      </div>
      <ArrowRight className="h-4 w-4 text-text-subtle transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

function BackgroundOrb() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-32 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-gradient-to-b from-sad/15 via-lonely/10 to-transparent blur-3xl" />
      <div className="absolute -bottom-40 right-0 h-[420px] w-[420px] rounded-full bg-gradient-to-tr from-hopeful/15 to-transparent blur-3xl" />
    </div>
  );
}
