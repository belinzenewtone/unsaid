'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { getClient, clearTokens, persistTokens } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { PublicAccount, AnonymousIdentity } from '@unsaid/types/api';

export function AuthBootstrap({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const set = useAuth((s) => s.set);
  const clear = useAuth((s) => s.clear);
  const hydrate = useAuth((s) => s.hydrate);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    async function run() {
      const access = window.localStorage.getItem('unsaid:access');
      if (!access) {
        hydrate();
        setReady(true);
        return;
      }
      try {
        const me = await getClient().me();
        if (cancelled) return;
        set(me.account, me.identity);
      } catch {
        clearTokens();
        clear();
      } finally {
        if (!cancelled) setReady(true);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [set, clear, hydrate]);

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="flex items-center gap-2 text-text-muted">
          <span className="h-1.5 w-1.5 animate-breathe rounded-full bg-text-muted" />
          <span className="h-1.5 w-1.5 animate-breathe rounded-full bg-text-muted [animation-delay:120ms]" />
          <span className="h-1.5 w-1.5 animate-breathe rounded-full bg-text-muted [animation-delay:240ms]" />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export function useLogout() {
  const clear = useAuth((s) => s.clear);
  const router = useRouter();
  return React.useCallback(async () => {
    try {
      await getClient().logout();
    } catch {
      // ignore - we still want to clear locally
    }
    clearTokens();
    clear();
    router.push('/');
  }, [clear, router]);
}

export function useLoginSuccess() {
  const set = useAuth((s) => s.set);
  return React.useCallback(
    (auth: { accessToken: string; refreshToken: string; account: PublicAccount; identity: AnonymousIdentity }) => {
      persistTokens(auth.accessToken, auth.refreshToken);
      set(auth.account, auth.identity);
    },
    [set],
  );
}
