'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createPostSchema, type CreatePostInput, type PostIntent } from '@unsaid/validation';
import { EMOTION_META, EMOTIONS, type Emotion } from '@unsaid/types/emotions';
import { ROOMS } from '@unsaid/types/rooms';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-store';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';

const intents: { id: PostIntent; label: string }[] = [
  { id: 'support', label: 'Need support' },
  { id: 'vent', label: 'Just venting' },
  { id: 'perspective', label: 'Perspective' },
];

export default function ComposePage() {
  const router = useRouter();
  const identity = useAuth((s) => s.identity);
  const { push } = useToast();
  const qc = useQueryClient();
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreatePostInput>({
    resolver: zodResolver(createPostSchema),
    defaultValues: { emotion: 'sad', roomId: null, visibility: 'public', intent: 'vent' },
  });

  const emotion = watch('emotion') as Emotion;
  const intent = watch('intent') as PostIntent;
  const content = watch('content') ?? '';
  const roomId = watch('roomId');

  const create = useMutation({
    mutationFn: (input: CreatePostInput) => getClient().createPost(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['posts'] });
      push({ title: "It's out.", description: 'You don’t have to carry it alone.' });
      router.push('/home');
    },
  });

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold tracking-tight">What is on your mind?</h1>
      <p className="mb-6 text-text-muted text-pretty">Take your time. There is no rush.</p>

      <form
        onSubmit={handleSubmit((values) => create.mutate(values))}
        className="rounded-[24px] border border-border bg-surface p-5 shadow-sm"
      >
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-surface-muted px-4 py-3">
          <span className="text-[12px] uppercase tracking-widest text-text-subtle">Will appear as</span>
          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-text">
            🌙 {identity?.displayName ?? 'You'}
          </span>
        </div>

        <Textarea
          placeholder="What is weighing on you?"
          rows={6}
          maxLength={2000}
          autoFocus
          {...register('content')}
        />
        <div className="mt-1 flex items-center justify-between text-[12px] text-text-subtle">
          <span>{content.length}/2000</span>
          {errors.content && <span className="text-danger">{errors.content.message}</span>}
        </div>

        <div className="mt-5">
          <p className="mb-2 text-[12px] uppercase tracking-widest text-text-subtle">How are you feeling?</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {EMOTIONS.map((e) => {
              const m = EMOTION_META[e];
              const active = emotion === e;
              return (
                <button
                  type="button"
                  key={e}
                  onClick={() => setValue('emotion', e, { shouldDirty: true })}
                  className={cn(
                    'flex flex-col items-center gap-0.5 rounded-2xl border px-3 py-2.5 text-[12px] transition-all',
                    active ? 'border-text/20 bg-text text-text-inverse' : 'border-border bg-surface text-text-muted hover:bg-surface-muted',
                  )}
                >
                  <span className="text-lg">{m.emoji}</span>
                  <span className="font-medium">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <p className="mb-2 text-[12px] uppercase tracking-widest text-text-subtle">Optional</p>
          <div className="flex flex-wrap gap-2">
            {intents.map((i) => (
              <button
                type="button"
                key={i.id}
                onClick={() => setValue('intent', i.id, { shouldDirty: true })}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-[13px] transition-colors',
                  intent === i.id
                    ? 'border-text/20 bg-text text-text-inverse'
                    : 'border-border bg-surface text-text-muted hover:bg-surface-muted',
                )}
              >
                {i.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <p className="mb-2 text-[12px] uppercase tracking-widest text-text-subtle">Space</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setValue('roomId', null, { shouldDirty: true })}
              className={cn(
                'rounded-full border px-3 py-1.5 text-[13px] transition-colors',
                !roomId ? 'border-text/20 bg-text text-text-inverse' : 'border-border bg-surface text-text-muted',
              )}
            >
              None
            </button>
            {ROOMS.map((r) => (
              <button
                type="button"
                key={r.id}
                onClick={() => setValue('roomId', r.id, { shouldDirty: true })}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-[13px] transition-colors',
                  roomId === r.id ? 'border-text/20 bg-text text-text-inverse' : 'border-border bg-surface text-text-muted',
                )}
              >
                {r.emoji} {r.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-5">
          <p className="text-[12px] text-text-subtle">
            No public name or email will be shown.
          </p>
          <Button type="submit" size="lg" disabled={isSubmitting || create.isPending}>
            {create.isPending ? 'Releasing…' : 'Release it'}
          </Button>
        </div>
      </form>
    </div>
  );
}
