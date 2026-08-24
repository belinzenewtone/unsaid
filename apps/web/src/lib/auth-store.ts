import { create } from 'zustand';
import type { AnonymousIdentity, PublicAccount } from '@unsaid/types/api';

interface AuthState {
  account: PublicAccount | null;
  identity: AnonymousIdentity | null;
  hydrated: boolean;
  hydrate: () => void;
  set: (account: PublicAccount, identity: AnonymousIdentity) => void;
  clear: () => void;
}

export const useAuth = create<AuthState>((set) => ({
  account: null,
  identity: null,
  hydrated: false,
  hydrate: () => set({ hydrated: true }),
  set: (account, identity) => set({ account, identity, hydrated: true }),
  clear: () => set({ account: null, identity: null, hydrated: true }),
}));
