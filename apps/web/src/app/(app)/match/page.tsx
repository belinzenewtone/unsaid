'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { EMOTION_META, EMOTIONS, type Emotion } from '@unsaid/types/emotions';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import { Avatar } from '@/components/ui/avatar';

export default function MatchPage() {
  const router = useRouter();
  const { push } = useToast();
  const [emotion, setEmotion] = React.useState<Emotion>('overwhelmed');
  const status = useQuery({
    queryKey: ['match-status'],
    queryFn: () => getClient().matchStatus(),
    refetchInterval: (q) => (q.state.data?.status === 'matched' ? false : 4000),
  });

  React.useEffect(() => {
    if (status.data?.status === 'matched' && status.data.match) {
      const t = setTimeout(() => router.push(`/chat/${status.data!.match!.conversationId}`), 1500);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [status.data, router]);

  const requestMut = useMutation({
    mutationFn: () => getClient().requestMatch({ emotion, conversationPreference: 'either', language: 'en' }),
    onSuccess: () => status.refetch(),
  });
  const cancelMut = useMutation({
    mutationFn: () => getClient().cancelMatch(),
    onSuccess: () => {
      status.refetch();
      push({ title: 'Search cancelled', description: 'You can try again whenever you are ready.' });
    },
  });

  if (status.data?.status === 'matched' && status.data.match) {
    const m = status.data.match;
    return (
      <div className="flex flex-col items-center pt-12 text-center">
        <p className="text-[12px] uppercase tracking-widest text-text-subtle">You are not the only one awake</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">You found someone who is here too.</h1>
        <div className="mt-8 grid grid-cols-2 items-center gap-6">
          <div className="flex flex-col items-center gap-2">
            <Avatar name="You" className="h-16 w-16" />
            <span className="text-sm text-text-muted">You</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Avatar name={m.partner.displayName} seed={m.partner.avatarSeed} className="h-16 w-16" />
            <span className="text-sm text-text">{m.partner.displayName}</span>
          </div>
        </div>
        <p className="mt-6 max-w-sm text-text-muted text-pretty">
          Both of you selected &ldquo;{EMOTION_META[m.emotion as Emotion]?.label ?? m.emotion}&rdquo;. Take a breath — opening in a moment.
        </p>
        <div className="mt-6 h-1 w-48 overflow-hidden rounded-full bg-surface-muted">
          <div className="h-full w-1/2 animate-pulse bg-brand" />
        </div>
      </div>
    );
  }

  if (status.data?.status === 'queued') {
    return (
      <div className="flex flex-col items-center pt-16 text-center">
        <div className="grid h-32 w-32 place-items-center rounded-full border border-border bg-surface">
          <span className="h-16 w-16 animate-breathe rounded-full bg-gradient-to-br from-sad/40 to-hopeful/40" />
        </div>
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">Finding someone who understands</h1>
        <p className="mt-2 max-w-sm text-text-muted text-pretty">We are looking for a person who is feeling something similar right now.</p>
        <Button variant="ghost" className="mt-6" onClick={() => cancelMut.mutate()}>
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold tracking-tight">Find someone who feels this too</h1>
      <p className="mb-6 text-text-muted text-pretty">Choose an emotion. We will match you with one other person who is online right now.</p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {EMOTIONS.slice(0, 9).map((e) => {
          const m = EMOTION_META[e];
          const active = emotion === e;
          return (
            <button
              key={e}
              onClick={() => setEmotion(e)}
              className={cn(
                'flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all',
                active ? 'border-text/20 bg-text text-text-inverse' : 'border-border bg-surface text-text hover:bg-surface-muted',
              )}
            >
              <span className="text-2xl">{m.emoji}</span>
              <span className="text-[14px] font-medium">{m.label}</span>
            </button>
          );
        })}
      </div>

      <Button
        size="xl"
        className="mt-8 w-full"
        onClick={() => requestMut.mutate()}
        disabled={requestMut.isPending}
      >
        {requestMut.isPending ? 'Searching…' : 'Find someone'}
      </Button>
      <p className="mt-3 text-center text-[12px] text-text-subtle">
        Matches are anonymous. You can leave at any time.
      </p>
    </div>
  );
}
