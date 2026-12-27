import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

const AUTH_PERSIST_PREF_KEY = 'infratrack_auth_persist';
let persistAuthSession = false;

try {
  if (typeof window !== 'undefined') {
    persistAuthSession = window.localStorage.getItem(AUTH_PERSIST_PREF_KEY) === '1';
  }
} catch {
  persistAuthSession = false;
}

export function setAuthPersistence(remember) {
  persistAuthSession = Boolean(remember);
  if (typeof window === 'undefined') return;
  try {
    if (persistAuthSession) {
      window.localStorage.setItem(AUTH_PERSIST_PREF_KEY, '1');
    } else {
      window.localStorage.removeItem(AUTH_PERSIST_PREF_KEY);
      for (const key of Object.keys(window.localStorage)) {
        if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
          window.localStorage.removeItem(key);
        }
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

export function clearAuthStorage() {
  persistAuthSession = false;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AUTH_PERSIST_PREF_KEY);
    window.localStorage.removeItem('infratrack_recent_accounts');
    for (const store of [window.localStorage, window.sessionStorage]) {
      for (const key of Object.keys(store)) {
        if (key.startsWith('sb-')) {
          store.removeItem(key);
        }
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

const authStorageAdapter = {
  getItem(key) {
    if (typeof window === 'undefined') return null;
    try {
      return window.sessionStorage.getItem(key) ?? window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    if (typeof window === 'undefined') return;
    try {
      if (persistAuthSession) {
        window.localStorage.setItem(key, value);
        window.sessionStorage.removeItem(key);
      } else {
        window.sessionStorage.setItem(key, value);
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage access errors
    }
  },
  removeItem(key) {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.removeItem(key);
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  },
};

export function isSupabaseConfigured() {
  return Boolean(
    supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
  );
}

export const supabase = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: authStorageAdapter,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

const memoryAuthStorage = (() => {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
  };
})();

/**
 * Creates a non-persistent Supabase client for Admin user provisioning
 * so signUp() creates real auth.users credentials without replacing the Admin session.
 */
export function createEphemeralAuthClient() {
  if (!isSupabaseConfigured()) return null;
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage: memoryAuthStorage,
      storageKey: `sb-provision-${Date.now()}`,
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
