import { ApiClient } from '@unsaid/api-client';
import * as SecureStore from 'expo-secure-store';

const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8000';

// ── In-memory token cache ─────────────────────────────────────────────────
// SecureStore is async; ApiClient.getAccessToken must be sync.
// We load once at startup and keep an in-memory mirror that stays in sync.
let _access: string | null = null;
let _refresh: string | null = null;

/** Call once at app startup before rendering any authenticated screen. */
export async function loadTokens(): Promise<boolean> {
  _access = await SecureStore.getItemAsync('unsaid:access');
  _refresh = await SecureStore.getItemAsync('unsaid:refresh');
  return !!_access;
}

/** Persist new tokens to SecureStore and update the in-memory cache. */
export async function persistTokens(access: string, refresh: string): Promise<void> {
  _access = access;
  _refresh = refresh;
  await Promise.all([
    SecureStore.setItemAsync('unsaid:access', access),
    SecureStore.setItemAsync('unsaid:refresh', refresh),
  ]);
  // Re-initialise the client so the new getters pick up the fresh values.
  _client = null;
  getClient();
}

/** Clear tokens from SecureStore and the in-memory cache (logout). */
export async function clearTokens(): Promise<void> {
  _access = null;
  _refresh = null;
  _client = null;
  await Promise.all([
    SecureStore.deleteItemAsync('unsaid:access'),
    SecureStore.deleteItemAsync('unsaid:refresh'),
  ]);
}

// ── Singleton API client ──────────────────────────────────────────────────
let _client: ApiClient | null = null;

export function getClient(): ApiClient {
  if (_client) return _client;
  _client = new ApiClient({
    baseUrl,
    // Sync getters — read the in-memory cache, not SecureStore directly.
    getAccessToken: () => _access,
    getRefreshToken: () => _refresh,
    onUnauthorized: async () => {
      if (!_refresh) return;
      try {
        // Use a temporary client without onUnauthorized to avoid recursion.
        const tmp = new ApiClient({ baseUrl, getAccessToken: () => _access, getRefreshToken: () => _refresh });
        const tokens = await tmp.refresh(_refresh);
        await persistTokens(tokens.accessToken, tokens.refreshToken);
      } catch {
        // Refresh failed — clear tokens so the auth guard redirects to login.
        await clearTokens();
      }
    },
  });
  return _client;
}
