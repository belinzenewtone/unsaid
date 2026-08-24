export default function AdminSafetyPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold">Safety</h1>
      <p className="mt-1 text-sm text-neutral-500">PII detection, crisis language, and risk scoring live in the moderation pipeline.</p>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        <Card title="PII detection" body="Automatically flags emails, phone numbers, URLs, IP addresses, credit-card-like sequences, and SSN-like patterns. Posts are allowed with a soft warning; high-risk content is held for review." />
        <Card title="Crisis language" body="Detects self-harm indicators. Posts are not blocked; users see a private safety resource banner." />
        <Card title="Hate & threats" body="Severe content is removed automatically and surfaced in the queue." />
        <Card title="Rate limits" body="Per-account limits for posts, replies, and matches prevent abuse." />
      </div>
    </div>
  );
}

function Card({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-neutral-600">{body}</p>
    </div>
  );
}
