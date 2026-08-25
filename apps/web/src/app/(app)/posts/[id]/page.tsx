'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { Avatar } from '@/components/ui/avatar';
import { Chip } from '@/components/ui/chip';
import { EMOTION_META, REACTION_META, type ReactionType, type Emotion } from '@unsaid/types/emotions';
import { PostCard, ReplyBubble } from '@/components/post';
import { useForm } from 'react-hook-form';
import { createReplySchema, type CreateReplyInput } from '@unsaid/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/loading';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { formatRelative } from '@/lib/utils';
import { useAuth } from '@/lib/auth-store';

export default function PostDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const identity = useAuth((s) => s.identity);
  const qc = useQueryClient();
  const post = useQuery({
    queryKey: ['post', params.id],
    queryFn: () => getClient().getPost(params.id),
    enabled: !!params.id,
  });
  const replies = useQuery({
    queryKey: ['replies', params.id],
    queryFn: () => getClient().listReplies(params.id),
    enabled: !!params.id,
  });

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<CreateReplyInput>({
    resolver: zodResolver(createReplySchema),
    defaultValues: { content: '' },
  });

  const replyMut = useMutation({
    mutationFn: (input: CreateReplyInput) => getClient().createReply(params.id, input),
    onSuccess: () => {
      reset({ content: '' });
      qc.invalidateQueries({ queryKey: ['replies', params.id] });
      qc.invalidateQueries({ queryKey: ['post', params.id] });
    },
  });

  if (post.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (post.isError || !post.data) return <ErrorState onRetry={() => post.refetch()} />;

  const meta = EMOTION_META[post.data.emotion as Emotion];

  return (
    <div>
      <button onClick={() => router.back()} className="mb-4 text-sm text-text-muted hover:text-text">← Back</button>
      <PostCard post={post.data} />

      <section className="mt-6">
        <h2 className="mb-3 text-[15px] font-semibold text-text">
          {post.data.replyCount} anonymous {post.data.replyCount === 1 ? 'response' : 'responses'}
        </h2>
        <div className="space-y-3">
          {replies.isLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : replies.data?.length === 0 ? (
            <EmptyState
              title="Be the first to respond."
              description="A short, kind note is often more than enough."
            />
          ) : (
            replies.data?.map((r) => <ReplyBubble key={r.id} reply={r} />)
          )}
        </div>
      </section>

      <form
        onSubmit={handleSubmit((v) => replyMut.mutate(v))}
        className="mt-6 rounded-2xl border border-border bg-surface p-4"
      >
        <div className="mb-2 flex items-center gap-2 text-[12px] text-text-muted">
          <Avatar name={identity?.displayName ?? 'You'} seed={identity?.avatarSeed} className="h-6 w-6" />
          Replying as <span className="font-medium text-text">{identity?.displayName}</span>
        </div>
        <Textarea
          placeholder="Say something kind…"
          rows={3}
          maxLength={1000}
          {...register('content')}
        />
        {errors.content && <p className="mt-1 text-[12px] text-danger">{errors.content.message}</p>}
        <div className="mt-3 flex items-center justify-between">
          <p className="text-[12px] text-text-subtle">Your reply is anonymous and visible to the community.</p>
          <Button type="submit" disabled={isSubmitting || replyMut.isPending}>
            {replyMut.isPending ? 'Sending…' : 'Send reply'}
          </Button>
        </div>
      </form>
    </div>
  );
}
