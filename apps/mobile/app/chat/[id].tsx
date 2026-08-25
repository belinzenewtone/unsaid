import { useEffect } from 'react';
import { useRouter } from 'expo-router';

/**
 * Private chat has been removed.  Any link that lands here redirects to home.
 */
export default function ChatScreen() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/');
  }, [router]);
  return null;
}
