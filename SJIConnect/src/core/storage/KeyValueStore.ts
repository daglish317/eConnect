import AsyncStorage from '@react-native-async-storage/async-storage';

/** Stockage local JSON (cache hors ligne, préférences d'appareil). */
export const KeyValueStore = {
  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await AsyncStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  },
  async set<T>(key: string, value: T): Promise<void> {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  },
  async remove(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
  },
  async removeByPrefix(prefix: string): Promise<void> {
    const keys = await AsyncStorage.getAllKeys();
    const targets = keys.filter((k) => k.startsWith(prefix));
    if (targets.length) await AsyncStorage.multiRemove(targets);
  },
};
