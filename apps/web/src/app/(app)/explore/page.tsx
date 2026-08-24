'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { EMOTION_META, EMOTIONS, type Emotion } from '@unsaid/types/emotions';
import { Chip } from '@/components/ui/chip';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PostCard } from '@/components/post';
import { Skeleton } from '@/components/ui/loading';
import { EmptyState } from '@/components/ui/states';

export default function ExplorePage() {
  const [emotion, setEmotion] = React.useState<Emotion | 'all'>('all');
  const posts = useQuery({
    queryKey: ['explore', emotion],
    queryFn: () => getClient().listPosts({ emotion: emotion === 'all' ? undefined : emotion, feed: 'supported', limit: 30 }),
  });
  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold tracking-tight">Explore</h1>
      <p className="mb-5 text-text-muted text-pretty">Filter by what you&rsquo;re feeling.</p>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2 scrollbar-none">
        <button
          onClick={() => setEmotion('all')}
          className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-[13px] transition-colors ${
            emotion === 'all' ? 'border-text/20 bg-text text-text-inverse' : 'border-border bg-surface text-text-muted'
          }`}
        >
          All feelings
        </button>
        {EMOTIONS.map((e) => {
          const m = EMOTION_META[e];
          return (
            <button
              key={e}
              onClick={() => setEmotion(e)}
              className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-[13px] transition-colors ${
                emotion === e ? 'border-text/20 bg-text text-text-inverse' : 'border-border bg-surface text-text-muted'
              }`}
            >
              <span>{m.emoji}</span>
              {m.label}
            </button>
          );
        })}
      </div>

      <div className="mt-5 space-y-4">
        {posts.isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : posts.data?.items.length === 0 ? (
          <EmptyState title="No posts in this space yet." description="Try another feeling, or write the first one." />
        ) : (
          posts.data?.items.map((p) => <PostCard key={p.id} post={p} />)
        )}
      </div>
    </div>
  );
}
