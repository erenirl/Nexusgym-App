import AsyncStorage from '@react-native-async-storage/async-storage';
import { StateStorage } from 'zustand/middleware';

export const STORAGE_KEYS = {
  APP_STATE: 'nexusgym_app_state_v1',
} as const;

const DEBOUNCE_MS = 350;
const pendingWrites = new Map<string, string>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

async function writeKeyNow(name: string): Promise<void> {
  const existing = timers.get(name);
  if (existing) {
    clearTimeout(existing);
    timers.delete(name);
  }
  const value = pendingWrites.get(name);
  if (value === undefined) return;
  pendingWrites.delete(name);
  try {
    await AsyncStorage.setItem(name, value);
  } catch {
    // Ignore quota/serialization errors gracefully
  }
}

export async function flushStorage(): Promise<void> {
  const keys = Array.from(pendingWrites.keys());
  await Promise.all(keys.map((k) => writeKeyNow(k)));
}

export const storageAdapter: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    const pending = pendingWrites.get(name);
    if (pending !== undefined) return pending;
    try {
      return await AsyncStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    pendingWrites.set(name, value);
    const prevTimer = timers.get(name);
    if (prevTimer) clearTimeout(prevTimer);
    const timer = setTimeout(() => {
      void writeKeyNow(name);
    }, DEBOUNCE_MS);
    timers.set(name, timer);
  },
  removeItem: async (name: string): Promise<void> => {
    const prevTimer = timers.get(name);
    if (prevTimer) {
      clearTimeout(prevTimer);
      timers.delete(name);
    }
    pendingWrites.delete(name);
    try {
      await AsyncStorage.removeItem(name);
    } catch {
      // Ignore errors
    }
  },
};
