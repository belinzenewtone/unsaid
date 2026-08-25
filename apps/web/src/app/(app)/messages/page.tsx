'use client';

import Link from 'next/link';
import { MessageCircleOff } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MessagesPage() {
  return (
    <div className="flex flex-col items-center pt-16 text-center">
      <div className="grid h-20 w-20 place-items-center rounded-full border border-border bg-surface-muted">
        <MessageCircleOff className="h-8 w-8 text-text-subtle" />
      </div>
      <h1 className="mt-6 text-xl font-semibold tracking-tight">No private messages</h1>
      <p className="mt-3 max-w-sm text-[14px] text-text-muted text-pretty">
        Unsaid does not have private messaging. All connections happen through
        public replies to posts — visible to moderators and the community.
        This keeps everyone safer.
      </p>
      <p className="mt-3 max-w-sm text-[13px] text-text-subtle text-pretty">
        To connect with someone, reply to their post. They will be notified
        and can reply back in the same thread.
      </p>
      <Button asChild className="mt-8">
        <Link href="/home">Go to the community</Link>
      </Button>
    </div>
  );
}
