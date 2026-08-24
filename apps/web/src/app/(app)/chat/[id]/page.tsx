'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/loading';
import { useAuth } from '@/lib/auth-store';
import { cn, formatRelative } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import * as DropdownMenu from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Flag, LogOut, XCircle } from 'lucide-react';

const WS_BASE = process.env.NEXT_PUBLIC_WS_BASE_URL ?? 'ws://localhost:8000';

export default function ChatPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const identity = useAuth((s) => s.identity);
  const qc = useQueryClient();
  const { push } = useToast();
  const [draft, setDraft] = React.useState('');
  const [liveMessages, setLiveMessages] = React.useState<Array<{ id: string; content: string; createdAt: string; senderIdentityId: string }>>([]);
  const scrollRef = React.useRef<HTMLDivElement | null>(null);

  const detail = useQuery({
    queryKey: ['conversation', params.id],
    queryFn: () => getClient().getConversation(params.id),
    enabled: !!params.id,
  });

  React.useEffect(() => {
    if (!detail.data) return;
    setLiveMessages(
      detail.data.messages.map((m) => ({
        id: m.id,
        content: m.content,
        createdAt: m.createdAt,
        senderIdentityId: m.senderIdentityId,
      })),
    );
  }, [detail.data]);

  // WebSocket
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const access = window.localStorage.getItem('unsaid:access');
    if (!access) return;
    const url = `${WS_BASE}/v1/ws/conversations/${params.id}?token=${encodeURIComponent(access)}`;
    const ws = new WebSocket(url);
    ws.onmessage = (ev) => {
      try {
        const payload = JSON.parse(ev.data);
        if (payload.type === 'message') {
          setLiveMessages((prev) =>
            prev.some((m) => m.id === payload.id)
              ? prev
              : [...prev, { id: payload.id, content: payload.content, createdAt: payload.createdAt, senderIdentityId: payload.senderIdentityId }],
          );
        }
      } catch {
        // ignore
      }
    };
    return () => ws.close();
  }, [params.id]);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [liveMessages.length]);

  const sendMut = useMutation({
    mutationFn: () => getClient().sendMessage(params.id, { content: draft.trim() }),
    onSuccess: (msg) => {
      setDraft('');
      setLiveMessages((prev) =>
        prev.some((m) => m.id === msg.id)
          ? prev
          : [...prev, { id: msg.id, content: msg.content, createdAt: msg.createdAt, senderIdentityId: msg.senderIdentityId }],
      );
    },
  });

  const leave = useMutation({
    mutationFn: () => getClient().leaveConversation(params.id),
    onSuccess: () => {
      push({ title: 'You left the conversation', description: 'You can return any time before it ends.' });
      router.push('/messages');
    },
  });
  const end = useMutation({
    mutationFn: () => getClient().endConversation(params.id),
    onSuccess: () => {
      push({ title: 'Conversation ended', description: 'Thank you for being there for someone.' });
      router.push('/messages');
    },
  });
  const report = useMutation({
    mutationFn: (reason: 'spam' | 'harassment' | 'hate' | 'self_harm' | 'sexual_content' | 'doxxing' | 'threats' | 'other') =>
      getClient().report({ targetType: 'message', targetId: params.id, reason }),
    onSuccess: () => push({ title: 'Reported', description: 'A moderator will look at this conversation.' }),
  });
  const block = useMutation({
    mutationFn: () => getClient().block({ identityId: detail.data!.partner.id }),
    onSuccess: () => {
      push({ title: 'Blocked', description: 'You will not see this person again.' });
      router.push('/messages');
    },
  });

  if (detail.isLoading) return <Skeleton className="h-96 w-full" />;
  if (!detail.data) return null;
  const partner = detail.data.partner;

  return (
    <div className="-mt-2 flex h-[calc(100vh-9rem)] flex-col">
      <header className="flex items-center gap-3 border-b border-border pb-3">
        <button onClick={() => router.back()} className="text-sm text-text-muted hover:text-text">←</button>
        <Avatar name={partner.displayName} seed={partner.avatarSeed} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-text">{partner.displayName}</p>
          <p className="text-[12px] text-text-subtle">
            Anonymous conversation{detail.data.expiresAt ? ` · ends ${formatRelative(detail.data.expiresAt)}` : ''}
          </p>
        </div>
        <DropdownMenu.DropdownMenu>
          <DropdownMenu.DropdownMenuTrigger asChild>
            <button className="rounded-lg p-1.5 text-text-subtle hover:bg-surface-muted hover:text-text" aria-label="Conversation options">
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenu.DropdownMenuTrigger>
          <DropdownMenu.DropdownMenuContent align="end">
            <DropdownMenu.DropdownMenuItem onSelect={() => block.mutate()}>
              <XCircle className="h-4 w-4" /> Block this person
            </DropdownMenu.DropdownMenuItem>
            <DropdownMenu.DropdownMenuItem onSelect={() => report.mutate('harassment')}>
              <Flag className="h-4 w-4" /> Report
            </DropdownMenu.DropdownMenuItem>
            <DropdownMenu.DropdownMenuItem onSelect={() => leave.mutate()}>
              <LogOut className="h-4 w-4" /> Leave
            </DropdownMenu.DropdownMenuItem>
            <DropdownMenu.DropdownMenuItem onSelect={() => end.mutate()}>
              End conversation
            </DropdownMenu.DropdownMenuItem>
          </DropdownMenu.DropdownMenuContent>
        </DropdownMenu.DropdownMenu>
      </header>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto py-4">
        {liveMessages.length === 0 && (
          <div className="grid h-full place-items-center">
            <p className="max-w-xs text-center text-text-muted text-pretty">
              You don&rsquo;t have to fill the silence. Take your time.
            </p>
          </div>
        )}
        {liveMessages.map((m) => {
          const mine = m.senderIdentityId === identity?.id;
          return (
            <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
              <div
                className={cn(
                  'max-w-[80%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed',
                  mine ? 'bg-brand text-text-inverse' : 'border border-border bg-surface text-text',
                )}
              >
                {m.content}
                <div className={cn('mt-1 text-[10px]', mine ? 'text-text-inverse/70' : 'text-text-subtle')}>
                  {formatRelative(m.createdAt)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <form
        className="flex items-end gap-2 border-t border-border pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          sendMut.mutate();
        }}
      >
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={1}
          maxLength={2000}
          placeholder="Write something…"
          className="min-h-[44px] flex-1"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (draft.trim()) sendMut.mutate();
            }
          }}
        />
        <Button type="submit" disabled={!draft.trim() || sendMut.isPending}>
          Send
        </Button>
      </form>
    </div>
  );
}
