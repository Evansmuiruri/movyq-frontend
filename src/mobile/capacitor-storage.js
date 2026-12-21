/**
 * Capacitor Storage Adapter
 * Replaces localStorage with Capacitor Preferences for native apps
 */

import { Preferences } from '@capacitor/preferences';

const STORAGE_PREFIX = 'pesamind_';

class CapacitorStorage {
  constructor() {
    this.isCapacitor = true;
  }

  async get(key) {
    try {
      const fullKey = STORAGE_PREFIX + key;
      const { value } = await Preferences.get({ key: fullKey });
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('Capacitor storage get error:', error);
      return null;
    }
  }

  async set(key, value) {
    try {
      const fullKey = STORAGE_PREFIX + key;
      await Preferences.set({
        key: fullKey,
        value: JSON.stringify(value)
      });
      return true;
    } catch (error) {
      console.error('Capacitor storage set error:', error);
      return false;
    }
  }

  async remove(key) {
    try {
      const fullKey = STORAGE_PREFIX + key;
      await Preferences.remove({ key: fullKey });
      return true;
    } catch (error) {
      console.error('Capacitor storage remove error:', error);
      return false;
    }
  }

  async clear() {
    try {
      // Get all keys and remove ones with prefix
      const { keys } = await Preferences.keys();
      const filteredKeys = keys.filter(k => k.startsWith(STORAGE_PREFIX));
      
      for (const key of filteredKeys) {
        await Preferences.remove({ key });
      }
      return true;
    } catch (error) {
      console.error('Capacitor storage clear error:', error);
      return false;
    }
  }
}

export default CapacitorStorage;