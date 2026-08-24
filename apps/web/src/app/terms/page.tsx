import Link from 'next/link';

export default function TermsPage() {
  return (
    <main className="container max-w-2xl py-16">
      <Link href="/" className="mb-8 inline-block text-sm text-text-muted hover:text-text">← Back</Link>
      <h1 className="text-3xl font-semibold tracking-tight">Terms</h1>
      <p className="mt-4 text-text-muted text-pretty">
        Be kind. Do not threaten, dox, or harass others. We may remove content or suspend accounts
        that break these rules. We do not provide crisis or therapy services. If you are in danger,
        contact local emergency services.
      </p>
      <h2 className="mt-10 text-xl font-semibold">Content</h2>
      <p className="mt-3 text-text-muted">
        You own what you write. You give us a limited license to display it in the product.
      </p>
      <h2 className="mt-8 text-xl font-semibold">Moderation</h2>
      <p className="mt-3 text-text-muted">
        We review reports promptly. Severe safety issues may result in content removal and account
        action. Limited moderation records may be retained for safety reasons.
      </p>
    </main>
  );
}
