import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <main className="container max-w-2xl py-16">
      <Link href="/" className="mb-8 inline-block text-sm text-text-muted hover:text-text">← Back</Link>
      <h1 className="text-3xl font-semibold tracking-tight">Privacy</h1>
      <p className="mt-4 text-text-muted text-pretty">
        We collect what we need to give you continuity (private account), safety (moderation), and a
        calm product. We do not sell your data, and we never display your real identity publicly.
      </p>
      <h2 className="mt-10 text-xl font-semibold">What we store</h2>
      <ul className="mt-4 list-disc space-y-2 pl-6 text-text-muted">
        <li>Your email and password hash (private, never displayed publicly).</li>
        <li>Your anonymous identity (display name and avatar seed).</li>
        <li>The posts, replies, and reactions you create under your anonymous identity.</li>
        <li>Your private journal entries — never shown to anyone but you.</li>
        <li>Limited security logs (e.g. login timestamps) to prevent abuse.</li>
      </ul>
      <h2 className="mt-10 text-xl font-semibold">What you can do</h2>
      <ul className="mt-4 list-disc space-y-2 pl-6 text-text-muted">
        <li>Delete any post or reply you wrote.</li>
        <li>Export your journal.</li>
        <li>Delete your account — your private data is removed, community posts are anonymized.</li>
      </ul>
    </main>
  );
}
