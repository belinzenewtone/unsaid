import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="container grid min-h-[60vh] place-items-center text-center">
      <div>
        <p className="text-[12px] uppercase tracking-widest text-text-subtle">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">This page is unsaid.</h1>
        <p className="mt-2 text-text-muted">It may have been moved, deleted, or never existed.</p>
        <Link href="/" className="mt-6 inline-block text-text underline">Back home</Link>
      </div>
    </main>
  );
}
