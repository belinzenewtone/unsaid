'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-store';
import { useToast } from '@/components/ui/toast';
import { useLogout } from '@/components/auth-bootstrap';
import { Avatar } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/loading';

export default function SettingsPage() {
  const identity = useAuth((s) => s.identity);
  const router = useRouter();
  const { push } = useToast();
  const logout = useLogout();
  const qc = useQueryClient();
  const [confirming, setConfirming] = React.useState(false);

  const deleteMut = useMutation({
    mutationFn: () => getClient().deleteAccount(),
    onSuccess: () => {
      push({ title: 'Account deleted', description: 'Your private data has been removed.' });
      logout();
    },
  });

  const blocks = useQuery({
    queryKey: ['blocks'],
    queryFn: () => getClient().listBlocks(),
  });

  const unblock = useMutation({
    mutationFn: (identityId: string) => getClient().unblock(identityId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['blocks'] });
      push({ title: 'Unblocked', description: 'You may see their posts again.' });
    },
    onError: () => push({ title: 'Could not unblock', description: 'Please try again.' }),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-[15px] font-semibold text-text">Your identity</h2>
        <p className="mt-1 text-[13px] text-text-muted">This is what other people see when you post.</p>
        <div className="mt-4 flex items-center gap-3">
          <Avatar name={identity?.displayName ?? 'You'} seed={identity?.avatarSeed} />
          <div>
            <p className="text-[14px] font-semibold text-text">{identity?.displayName}</p>
            <p className="text-[12px] text-text-subtle">Anonymous persona</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-[15px] font-semibold text-text">Privacy</h2>
        <ul className="mt-3 space-y-3 text-[14px] text-text-muted">
          <li className="flex items-start gap-2">
            <span className="mt-0.5 text-hopeful">✓</span>
            Your real email is never displayed publicly.
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 text-hopeful">✓</span>
            Your private journal stays private, always.
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 text-hopeful">✓</span>
            Notifications never include post content.
          </li>
        </ul>
        <p className="mt-4 text-[12px] text-text-subtle">
          Read the full <a className="underline" href="/privacy">privacy policy</a>.
        </p>
      </section>

      {/* ── Blocked people ───────────────────────────────────────────────── */}
      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-[15px] font-semibold text-text">Blocked people</h2>
        <p className="mt-1 text-[13px] text-text-muted">People you have blocked will not appear in your feed.</p>
        <div className="mt-4">
          {blocks.isLoading ? (
            <Skeleton className="h-10 w-full" />
          ) : blocks.isError ? (
            <p className="text-[13px] text-danger">Could not load blocked list.</p>
          ) : !blocks.data?.length ? (
            <p className="text-[13px] text-text-subtle">You have not blocked anyone.</p>
          ) : (
            <ul className="space-y-2">
              {blocks.data.map((blocked) => (
                <li key={blocked.id} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Avatar name={blocked.displayName} seed={blocked.avatarSeed} className="h-8 w-8" />
                    <span className="text-[14px] text-text">{blocked.displayName}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => unblock.mutate(blocked.id)}
                    disabled={unblock.isPending}
                  >
                    Unblock
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-[15px] font-semibold text-text">Account</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Button variant="secondary" onClick={logout}>Sign out</Button>
          <Button variant="danger" onClick={() => setConfirming(true)}>Delete account</Button>
        </div>
      </section>

      {confirming && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-text/30 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <h3 className="text-lg font-semibold">Delete your account?</h3>
            <p className="mt-2 text-[14px] text-text-muted">
              This removes your private journal and personal data. Your community posts will be removed from the feed.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
              <Button variant="danger" onClick={() => deleteMut.mutate()} disabled={deleteMut.isPending}>
                {deleteMut.isPending ? 'Deleting…' : 'Yes, delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
