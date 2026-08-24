import { ApiClient } from '@unsaid/api-client';

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000';

let _client: ApiClient | null = null;

export function getClient(): ApiClient {
  if (_client) return _client;
  _client = new ApiClient({
    baseUrl,
    getAccessToken: () => {
      if (typeof window === 'undefined') return null;
      return window.localStorage.getItem('unsaid:access');
    },
    getRefreshToken: () => {
      if (typeof window === 'undefined') return null;
      return window.localStorage.getItem('unsaid:refresh');
    },
    onUnauthorized: async () => {
      // naive refresh attempt; a real implementation uses httpOnly cookies + rotation
      if (typeof window === 'undefined') return;
      const refresh = window.localStorage.getItem('unsaid:refresh');
      if (!refresh) return;
      try {
        const r = await fetch(`${baseUrl}/v1/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: refresh }),
        });
        if (!r.ok) throw new Error('refresh failed');
        const data = await r.json();
        window.localStorage.setItem('unsaid:access', data.accessToken);
        window.localStorage.setItem('unsaid:refresh', data.refreshToken);
      } catch {
        window.localStorage.removeItem('unsaid:access');
        window.localStorage.removeItem('unsaid:refresh');
      }
    },
  });
  return _client;
}

export function persistTokens(access: string, refresh: string) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem('unsaid:access', access);
  window.localStorage.setItem('unsaid:refresh', refresh);
}

export function clearTokens() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem('unsaid:access');
  window.localStorage.removeItem('unsaid:refresh');
}
