'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { Avatar } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/loading';
import { EmptyState } from '@/components/ui/states';
import { formatRelative } from '@/lib/utils';
import Link from 'next/link';

export default function MessagesPage() {
  const list = useQuery({
    queryKey: ['conversations'],
    queryFn: () => getClient().listConversations(),
  });
  return (
    <div>
      <h1 className="mb-5 text-2xl font-semibold tracking-tight">Messages</h1>
      {list.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
        </div>
      ) : list.data?.length === 0 ? (
        <EmptyState
          title="No conversations yet."
          description="When you match with someone, your private chat will live here."
        />
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
          {list.data?.map((c) => (
            <Link
              key={c.id}
              href={`/chat/${c.id}`}
              className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-muted"
            >
              <Avatar name={c.partner.displayName} seed={c.partner.avatarSeed} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[14px] font-medium text-text">{c.partner.displayName}</span>
                  <span className="shrink-0 text-[11px] text-text-subtle">{formatRelative(c.updatedAt)}</span>
                </div>
                <p className="truncate text-[13px] text-text-muted">
                  {c.lastMessage ?? 'Anonymous conversation started.'}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
