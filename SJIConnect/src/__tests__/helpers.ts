import { vi } from 'vitest';

/** Stockage mémoire pour remplacer AsyncStorage (natif) dans les tests. */
export function mockAsyncStorage() {
  const store = new Map<string, string>();
  vi.doMock('@react-native-async-storage/async-storage', () => ({
    default: {
      getItem: async (k: string) => store.get(k) ?? null,
      setItem: async (k: string, v: string) => { store.set(k, v); },
      removeItem: async (k: string) => { store.delete(k); },
      getAllKeys: async () => [...store.keys()],
      multiRemove: async (ks: string[]) => { ks.forEach((k) => store.delete(k)); },
    },
  }));
  return store;
}

export const mockSupabaseClient = () => vi.doMock('@/core/supabase/client', () => ({ supabase: {} }));
