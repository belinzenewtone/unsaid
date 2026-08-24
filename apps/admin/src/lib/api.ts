import { ApiClient } from '@unsaid/api-client';

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000';

let _client: ApiClient | null = null;

export function getClient(): ApiClient {
  if (_client) return _client;
  _client = new ApiClient({
    baseUrl,
    getAccessToken: () => (typeof window === 'undefined' ? null : window.localStorage.getItem('unsaid:admin:access')),
    getRefreshToken: () => (typeof window === 'undefined' ? null : window.localStorage.getItem('unsaid:admin:refresh')),
  });
  return _client;
}
