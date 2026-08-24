'use client';

import * as React from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/loading';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { PostCard } from '@/components/post';
import { ROOMS } from '@unsaid/types/rooms';
import { EMOTION_META, type Emotion } from '@unsaid/types/emotions';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/toast';

type FeedKey = 'latest' | 'supported' | 'personal';

export function FeedView() {
  const router = useRouter();
  const { push } = useToast();
  const [feed, setFeed] = React.useState<FeedKey>('latest');
  const [roomId, setRoomId] = React.useState<string | null>(null);

  const rooms = useQuery({
    queryKey: ['rooms'],
    queryFn: () => getClient().listRooms(),
    staleTime: 5 * 60_000,
  });

  const posts = useInfiniteQuery({
    queryKey: ['posts', feed, roomId],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      getClient().listPosts({ cursor: pageParam as string | undefined, feed, roomId: roomId ?? undefined, limit: 20 }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

  React.useEffect(() => {
    if (posts.error) {
      push({ title: 'Could not load the feed', description: 'Please try again.', variant: 'danger' });
    }
  }, [posts.error, push]);

  const all = posts.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div>
      <Tabs value={feed} onValueChange={(v) => setFeed(v as FeedKey)}>
        <TabsList>
          <TabsTrigger value="latest">Latest</TabsTrigger>
          <TabsTrigger value="supported">Most supported</TabsTrigger>
          <TabsTrigger value="personal">For you</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setRoomId(null)}
          className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-[13px] transition-colors ${
            !roomId ? 'border-text/20 bg-text text-text-inverse' : 'border-border bg-surface text-text-muted hover:text-text'
          }`}
        >
          All spaces
        </button>
        {rooms.data?.map((r) => (
          <button
            key={r.id}
            onClick={() => setRoomId(r.id)}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors ${
              roomId === r.id ? 'border-text/20 bg-text text-text-inverse' : 'border-border bg-surface text-text-muted hover:text-text'
            }`}
          >
            <span>{r.emoji}</span>
            {r.name}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-4">
        {posts.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-[20px] border border-border bg-surface p-5">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="h-3 w-1/5" />
                  </div>
                </div>
                <Skeleton className="mt-4 h-16 w-full" />
              </div>
            ))}
          </div>
        ) : posts.isError ? (
          <ErrorState onRetry={() => posts.refetch()} />
        ) : all.length === 0 ? (
          <EmptyState
            title="Nothing here yet."
            description="You could be the first person to say something."
            action={
              <button
                onClick={() => router.push('/compose')}
                className="inline-flex h-10 items-center rounded-xl bg-brand px-4 text-sm font-medium text-text-inverse hover:bg-brand-soft"
              >
                Share what is on your mind
              </button>
            }
          />
        ) : (
          all.map((p) => <PostCard key={p.id} post={p} />)
        )}

        {posts.hasNextPage && (
          <div className="flex justify-center pt-2">
            <button
              onClick={() => posts.fetchNextPage()}
              disabled={posts.isFetchingNextPage}
              className="rounded-xl border border-border bg-surface px-4 py-2 text-sm text-text-muted hover:bg-surface-muted"
            >
              {posts.isFetchingNextPage ? 'Loading…' : 'Load more'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
