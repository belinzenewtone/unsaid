'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function MatchPage() {
  return (
    <div className="flex flex-col items-center pt-16 text-center">
      <h1 className="text-xl font-semibold tracking-tight">Anonymous matching is no longer available</h1>
      <p className="mt-3 max-w-sm text-[14px] text-text-muted text-pretty">
        We removed private one-to-one chat to keep this space safer.
        You can still connect with people by sharing something and replying
        to each other in the community.
      </p>
      <Button asChild className="mt-8">
        <Link href="/home">Go to the community</Link>
      </Button>
    </div>
  );
}
