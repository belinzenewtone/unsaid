'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getClient } from '@/lib/api';
import { useLoginSuccess } from '@/components/auth-bootstrap';
import { Spinner } from '@/components/ui/loading';

export default function MagicLinkConsumePage() {
  const params = useSearchParams();
  const router = useRouter();
  const onSuccess = useLoginSuccess();
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const token = params.get('token');
    if (!token) {
      setError('Missing token.');
      return;
    }
    (async () => {
      try {
        const auth = await getClient().consumeMagicLink(token);
        onSuccess(auth);
        router.push('/home');
      } catch {
        setError('This link is invalid or has expired.');
      }
    })();
  }, [params, router, onSuccess]);

  return (
    <main className="container grid min-h-[60vh] place-items-center">
      {error ? (
        <div className="text-center">
          <p className="text-text">{error}</p>
          <a className="mt-4 inline-block text-sm text-text-muted underline" href="/magic-link">Try again</a>
        </div>
      ) : (
        <div className="flex items-center gap-3 text-text-muted">
          <Spinner /> Signing you in…
        </div>
      )}
    </main>
  );
}
