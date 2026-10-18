import { Platform } from 'react-native';

const memoryStore: Record<string, string> = {};

export const Storage = {
  async setItem(key: string, value: string): Promise<void> {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
        return;
      }
      try {
        const SecureStore = require('expo-secure-store');
        await SecureStore.setItemAsync(key, value);
        return;
      } catch {
        memoryStore[key] = value;
      }
    } catch {
      memoryStore[key] = value;
    }
  },

  async getItem(key: string): Promise<string | null> {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      try {
        const SecureStore = require('expo-secure-store');
        return await SecureStore.getItemAsync(key);
      } catch {
        return memoryStore[key] || null;
      }
    } catch {
      return memoryStore[key] || null;
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
        return;
      }
      try {
        const SecureStore = require('expo-secure-store');
        await SecureStore.deleteItemAsync(key);
        return;
      } catch {
        delete memoryStore[key];
      }
    } catch {
      delete memoryStore[key];
    }
  },
};
