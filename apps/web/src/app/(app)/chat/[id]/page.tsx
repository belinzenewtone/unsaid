'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Private chat has been removed.  Any link that lands here redirects
 * to the community home.
 */
export default function ChatPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/home');
  }, [router]);
  return null;
}
