'use client';

import { ROOMS } from '@unsaid/types/rooms';
import { EMOTION_META, type Emotion } from '@unsaid/types/emotions';
import { REACTION_META, type ReactionType } from '@unsaid/types/reactions';
import type { PostDto, ReplyDto } from '@unsaid/types/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { Avatar } from '@/components/ui/avatar';
import { Chip } from '@/components/ui/chip';
import { useToast } from '@/components/ui/toast';
import { formatRelative } from '@/lib/utils';
import { Heart, MessageCircle, MoreHorizontal, Flag, Trash2 } from 'lucide-react';
import * as DropdownMenu from '@/components/ui/dropdown-menu';
import { useState } from 'react';
import { useAuth } from '@/lib/auth-store';
import { useRouter } from 'next/navigation';

export function PostCard({ post, onOpen }: { post: PostDto; onOpen?: () => void }) {
  const router = useRouter();
  const identity = useAuth((s) => s.identity);
  const meta = EMOTION_META[post.emotion as Emotion];
  const room = post.roomId ? ROOMS.find((r) => r.id === post.roomId) : null;
  const { push } = useToast();
  const qc = useQueryClient();
  const [showReport, setShowReport] = useState(false);
  const isMine = identity?.id === post.identity.id;

  const reaction = useMutation({
    mutationFn: (type: ReactionType) => getClient().toggleReaction(post.id, type),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['posts'] }),
  });

  const del = useMutation({
    mutationFn: () => getClient().deletePost(post.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['posts'] });
      push({ title: 'Post removed', description: 'Your post is no longer visible.' });
    },
  });

  const hide = useMutation({
    mutationFn: () => getClient().hidePost(post.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['posts'] }),
  });

  const reportMut = useMutation({
    mutationFn: (reason: 'spam' | 'harassment' | 'hate' | 'self_harm' | 'sexual_content' | 'doxxing' | 'threats' | 'other') =>
      getClient().report({ targetType: 'post', targetId: post.id, reason }),
    onSuccess: () => push({ title: 'Report received', description: 'Thank you. A moderator will review it.' }),
  });

  const blockMut = useMutation({
    mutationFn: () => getClient().block({ identityId: post.identity.id }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['posts'] });
      push({ title: 'Blocked', description: 'You will not see posts from this person again.' });
    },
    onError: () => push({ title: 'Could not block', description: 'Please try again.' }),
  });

  return (
    <article
      className="rounded-[20px] border border-border bg-surface p-5 shadow-xs transition-shadow hover:shadow-sm"
      onClick={(e) => {
        const t = e.target as HTMLElement;
        if (t.closest('button, a, [role="menuitem"]')) return;
        onOpen?.();
        router.push(`/posts/${post.id}`);
      }}
    >
      <header className="flex items-start gap-3">
        <Avatar name={post.identity.displayName} seed={post.identity.avatarSeed} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-[14px] font-semibold text-text">{post.identity.displayName}</span>
            <span className="text-text-subtle">·</span>
            <span className="text-[12px] text-text-muted">{formatRelative(post.createdAt)}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {meta && <Chip tone={meta.accent as never}>{meta.emoji} {meta.label}</Chip>}
            {room && <Chip tone="calm" className="opacity-80">{room.emoji} {room.name}</Chip>}
            {post.editedAt && <span className="text-[11px] text-text-subtle">edited</span>}
          </div>
        </div>
        <DropdownMenu.DropdownMenu>
          <DropdownMenu.DropdownMenuTrigger asChild>
            <button
              aria-label="More"
              className="rounded-lg p-1.5 text-text-subtle transition-colors hover:bg-surface-muted hover:text-text"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenu.DropdownMenuTrigger>
          <DropdownMenu.DropdownMenuContent align="end">
            {isMine ? (
              <>
                <DropdownMenu.DropdownMenuItem
                  onSelect={(e) => {
                    e.preventDefault();
                    del.mutate();
                  }}
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </DropdownMenu.DropdownMenuItem>
                <DropdownMenu.DropdownMenuItem onSelect={() => hide.mutate()}>
                  Hide from my feed
                </DropdownMenu.DropdownMenuItem>
              </>
            ) : (
              <>
                <DropdownMenu.DropdownMenuItem onSelect={() => setShowReport((v) => !v)}>
                  <Flag className="h-4 w-4" /> Report
                </DropdownMenu.DropdownMenuItem>
                <DropdownMenu.DropdownMenuItem
                  onSelect={() => blockMut.mutate()}
                  disabled={blockMut.isPending}
                >
                  Block this person
                </DropdownMenu.DropdownMenuItem>
              </>
            )}
          </DropdownMenu.DropdownMenuContent>
        </DropdownMenu.DropdownMenu>
      </header>

      <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-text text-pretty">
        {post.content}
      </p>

      {showReport && (
        <div className="mt-3 rounded-xl border border-border bg-surface-muted p-3 text-[13px] text-text-muted">
          <p className="mb-2 text-text">Why are you reporting this?</p>
          <div className="flex flex-wrap gap-1.5">
            {(['spam', 'harassment', 'hate', 'self_harm', 'sexual_content', 'doxxing', 'threats', 'other'] as const).map((r) => (
              <button
                key={r}
                onClick={() => {
                  reportMut.mutate(r);
                  setShowReport(false);
                }}
                className="rounded-full border border-border bg-surface px-3 py-1 text-text hover:bg-surface-sunken"
              >
                {r.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
      )}

      <footer className="mt-4 flex items-center gap-1.5">
        {(Object.keys(REACTION_META) as ReactionType[]).map((rt) => {
          const r = REACTION_META[rt];
          const count = post.reactionCounts[rt] ?? 0;
          const active = post.viewerReactions.includes(rt);
          return (
            <button
              key={rt}
              onClick={(e) => {
                e.stopPropagation();
                reaction.mutate(rt);
              }}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12.5px] transition-all ${
                active
                  ? 'border-brand/30 bg-brand/5 text-text'
                  : 'border-border bg-surface text-text-muted hover:bg-surface-muted hover:text-text'
              }`}
              aria-pressed={active}
              aria-label={`${r.label} (${count})`}
            >
              <span aria-hidden>{r.emoji}</span>
              {count > 0 && <span className="tabular-nums">{count}</span>}
            </button>
          );
        })}
        <span className="ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12.5px] text-text-muted">
          <MessageCircle className="h-3.5 w-3.5" /> {post.replyCount}
        </span>
      </footer>
    </article>
  );
}

export function ReplyBubble({ reply }: { reply: ReplyDto }) {
  return (
    <div className="flex gap-3">
      <Avatar name={reply.identity.displayName} seed={reply.identity.avatarSeed} className="h-8 w-8" />
      <div className="flex-1 rounded-2xl border border-border bg-surface p-3.5">
        <div className="flex items-center gap-2 text-[12px]">
          <span className="font-medium text-text">{reply.identity.displayName}</span>
          <span className="text-text-subtle">·</span>
          <span className="text-text-muted">{formatRelative(reply.createdAt)}</span>
        </div>
        <p className="mt-1.5 text-[14px] leading-relaxed text-text text-pretty">{reply.content}</p>
      </div>
    </div>
  );
}
