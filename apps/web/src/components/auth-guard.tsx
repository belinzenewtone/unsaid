'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-store';

/**
 * Wraps protected app routes. Waits for the auth bootstrap hydration to
 * complete, then redirects to /login if no account is present.
 *
 * This is a client component so it can read Zustand store state on the
 * browser — it renders nothing until hydration is confirmed to avoid
 * flashing the shell for unauthenticated visitors.
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const account = useAuth((s) => s.account);
  const hydrated = useAuth((s) => s.hydrated);
  const router = useRouter();

  React.useEffect(() => {
    if (hydrated && !account) {
      router.replace('/login');
    }
  }, [hydrated, account, router]);

  // Don't render the shell until we know the auth state — prevents
  // authenticated-only data fetches from firing as unauthenticated.
  if (!hydrated || !account) {
    return null;
  }

  return <>{children}</>;
}
