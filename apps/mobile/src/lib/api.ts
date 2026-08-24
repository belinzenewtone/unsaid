import { ApiClient } from '@unsaid/api-client';
import * as SecureStore from 'expo-secure-store';

const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8000';

let _client: ApiClient | null = null;

export function getClient(): ApiClient {
  if (_client) return _client;
  _client = new ApiClient({
    baseUrl,
    getAccessToken: async () => SecureStore.getItemAsync('unsaid:access').then((v) => v ?? null),
    getRefreshToken: async () => SecureStore.getItemAsync('unsaid:refresh').then((v) => v ?? null),
  });
  return _client;
}

export async function persistTokens(access: string, refresh: string) {
  await SecureStore.setItemAsync('unsaid:access', access);
  await SecureStore.setItemAsync('unsaid:refresh', refresh);
}
export async function clearTokens() {
  await SecureStore.deleteItemAsync('unsaid:access');
  await SecureStore.deleteItemAsync('unsaid:refresh');
}
