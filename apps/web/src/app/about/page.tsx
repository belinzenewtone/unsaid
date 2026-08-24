import Link from 'next/link';
import type { Metadata } from 'next';
import { TopBar } from '@/components/nav';

export const metadata: Metadata = {
  title: 'About — Unsaid',
  description: 'What we believe. What we don’t do. How we keep you safe.',
};

export default function AboutPage() {
  return (
    <>
      <TopBar />
      <main className="container max-w-2xl py-16">
        <h1 className="text-3xl font-semibold tracking-tight">What we believe</h1>
        <p className="mt-4 text-text-muted text-pretty">
          The internet makes it easy to be loud and hard to be honest. Unsaid is for the second
          one. We give you a private account so you can return across devices, recover access,
          and stay safe — and an anonymous identity so you can be real without being exposed.
        </p>
        <h2 className="mt-10 text-xl font-semibold">Three principles</h2>
        <ol className="mt-4 space-y-3 text-text-muted">
          <li><strong className="text-text">Privacy first.</strong> We never display your real name, email, or precise location publicly.</li>
          <li><strong className="text-text">No popularity economy.</strong> No follower counts, no karma. Reactions are emotional, not metric.</li>
          <li><strong className="text-text">Emotional safety.</strong> Calm design, conservative defaults, human moderation, AI assistance only when it helps.</li>
        </ol>
        <h2 className="mt-10 text-xl font-semibold">What we don&rsquo;t do</h2>
        <ul className="mt-4 space-y-2 text-text-muted">
          <li>• We don&rsquo;t sell your data.</li>
          <li>• We don&rsquo;t show ads in the community feed.</li>
          <li>• We don&rsquo;t pretend AI is a therapist. It is a mirror, with limits.</li>
        </ul>
        <div className="mt-12 flex gap-3">
          <Link href="/signup" className="inline-flex h-11 items-center rounded-2xl bg-brand px-5 text-sm font-medium text-text-inverse hover:bg-brand-soft">
            Create an anonymous account
          </Link>
          <Link href="/" className="inline-flex h-11 items-center rounded-2xl border border-border bg-surface px-5 text-sm font-medium text-text hover:bg-surface-muted">
            Back home
          </Link>
        </div>
      </main>
    </>
  );
}
