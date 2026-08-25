'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { EMOTION_META, EMOTIONS, type Emotion } from '@unsaid/types/emotions';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { Skeleton } from '@/components/ui/loading';
import { formatRelative, cn } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import { Sparkles, Trash2 } from 'lucide-react';

export default function JournalPage() {
  const qc = useQueryClient();
  const { push } = useToast();
  const list = useQuery({ queryKey: ['journal'], queryFn: () => getClient().listJournal() });
  const insights = useQuery({ queryKey: ['journal-insights'], queryFn: () => getClient().journalInsights() });
  const [content, setContent] = React.useState('');
  const [emotion, setEmotion] = React.useState<Emotion | null>(null);
  // Entry pending deletion — shows the confirmation modal when set.
  const [pendingDelete, setPendingDelete] = React.useState<string | null>(null);

  const create = useMutation({
    mutationFn: () => getClient().createJournalEntry({ content, emotion }),
    onSuccess: () => {
      setContent('');
      setEmotion(null);
      qc.invalidateQueries({ queryKey: ['journal'] });
      qc.invalidateQueries({ queryKey: ['journal-insights'] });
      push({ title: 'Saved privately', description: 'Only you can read this.' });
    },
  });

  const reflect = useMutation({
    mutationFn: () => getClient().journalReflect(),
    onSuccess: (data) => push({ title: 'A reflection', description: data.reflection }),
  });

  const del = useMutation({
    mutationFn: (id: string) => getClient().deleteJournalEntry(id),
    onSuccess: () => {
      setPendingDelete(null);
      qc.invalidateQueries({ queryKey: ['journal'] });
      push({ title: 'Entry deleted', description: 'That moment is gone from your journal.' });
    },
  });

  return (
    <div>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">Private journal</h1>
      <p className="mb-6 text-text-muted text-pretty">A space that stays yours. Never shared, never public.</p>

      {/* ── Insights summary ────────────────────────────────────────────── */}
      {insights.data && (insights.data.dominantEmotion || insights.data.entriesThisWeek > 0) && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface-muted px-4 py-3 text-[13px] text-text-muted">
          {insights.data.entriesThisWeek > 0 && (
            <span>
              <span className="font-semibold text-text">{insights.data.entriesThisWeek}</span>{' '}
              {insights.data.entriesThisWeek === 1 ? 'entry' : 'entries'} this week
            </span>
          )}
          {insights.data.dominantEmotion && (
            <>
              {insights.data.entriesThisWeek > 0 && <span className="text-text-subtle">·</span>}
              <span>
                Mostly feeling{' '}
                <span className="font-semibold text-text">
                  {EMOTION_META[insights.data.dominantEmotion as Emotion]?.label ?? insights.data.dominantEmotion}
                </span>
                {EMOTION_META[insights.data.dominantEmotion as Emotion]
                  ? ` ${EMOTION_META[insights.data.dominantEmotion as Emotion].emoji}`
                  : ''}
              </span>
            </>
          )}
        </div>
      )}

      <div className="rounded-[20px] border border-border bg-surface p-5 shadow-xs">
        <Textarea
          rows={4}
          maxLength={10000}
          placeholder="Write whatever is here right now…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {EMOTIONS.map((e) => {
            const m = EMOTION_META[e];
            return (
              <button
                key={e}
                onClick={() => setEmotion(emotion === e ? null : e)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-[13px] transition-colors',
                  emotion === e
                    ? 'border-text/20 bg-text text-text-inverse'
                    : 'border-border bg-surface text-text-muted hover:bg-surface-muted',
                )}
              >
                {m.emoji} {m.label}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <span className="text-[12px] text-text-subtle">{content.length}/10000</span>
          <Button onClick={() => create.mutate()} disabled={!content.trim() || create.isPending}>
            {create.isPending ? 'Saving…' : 'Save entry'}
          </Button>
        </div>
      </div>

      {insights.data?.suggestion && (
        <div className="mt-4 rounded-2xl border border-hopeful/30 bg-hopeful/5 p-4 text-[13px] text-text">
          <Sparkles className="mr-1.5 inline h-4 w-4 text-hopeful" />
          {insights.data.suggestion}
        </div>
      )}

      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-[15px] font-semibold text-text">Entries</h2>
        <Button variant="ghost" size="sm" onClick={() => reflect.mutate()} disabled={reflect.isPending}>
          <Sparkles className="h-3.5 w-3.5" /> Reflect
        </Button>
      </div>

      <div className="mt-3 space-y-3">
        {list.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : list.isError ? (
          <ErrorState onRetry={() => list.refetch()} />
        ) : list.data?.length === 0 ? (
          <EmptyState
            title="Your journal is empty."
            description="A small note is enough to start."
          />
        ) : (
          list.data?.map((entry) => (
            <article key={entry.id} className="rounded-2xl border border-border bg-surface p-4">
              <header className="mb-2 flex items-center justify-between text-[12px] text-text-muted">
                <span>{formatRelative(entry.createdAt)}</span>
                <div className="flex items-center gap-2">
                  {entry.emotion && (
                    <span className="rounded-full bg-surface-muted px-2 py-0.5 text-text">
                      {EMOTION_META[entry.emotion as Emotion]?.emoji ?? ''} {entry.emotion}
                    </span>
                  )}
                  <button
                    onClick={() => setPendingDelete(entry.id)}
                    className="rounded-md p-1 text-text-subtle hover:bg-surface-muted hover:text-text"
                    aria-label="Delete entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </header>
              <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-text text-pretty">{entry.content}</p>
            </article>
          ))
        )}
      </div>

      {/* ── Delete confirmation modal ────────────────────────────────────── */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-text/30 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <h3 className="text-[16px] font-semibold text-text">Delete this entry?</h3>
            <p className="mt-2 text-[13px] text-text-muted">
              This cannot be undone. The entry will be removed from your journal permanently.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setPendingDelete(null)} disabled={del.isPending}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() => del.mutate(pendingDelete)}
                disabled={del.isPending}
              >
                {del.isPending ? 'Deleting…' : 'Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
