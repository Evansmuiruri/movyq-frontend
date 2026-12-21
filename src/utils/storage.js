const STORAGE_PREFIX = 'pesamind_';

class Storage {
  async get(key) {
    try {
      const value = localStorage.getItem(STORAGE_PREFIX + key);
      return value ? JSON.parse(value) : null;
    } catch { return null; }
  }

  async set(key, value) {
    try {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
      return true;
    } catch { return false; }
  }

  async remove(key) {
    try {
      localStorage.removeItem(STORAGE_PREFIX + key);
      return true;
    } catch { return false; }
  }

  async clear() {
    try {
      const keys = Object.keys(localStorage).filter(k => k.startsWith(STORAGE_PREFIX));
      keys.forEach(k => localStorage.removeItem(k));
      return true;
    } catch { return false; }
  }
}

export const storage = new Storage();

export const getToken = () => storage.get('token');
export const setToken = (token) => storage.set('token', token);
export const removeToken = () => storage.remove('token');

export const getUser = () => storage.get('user');
export const setUser = (user) => storage.set('user', user);
export const removeUser = () => storage.remove('user');