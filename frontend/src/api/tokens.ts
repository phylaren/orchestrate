const STORAGE_KEY = 'orchestrate.session';

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: number;
  refreshExpiresAt: number;
}

type Listener = (tokens: StoredTokens | null) => void;

let current: StoredTokens | null = read();
const listeners = new Set<Listener>();

function read(): StoredTokens | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredTokens;
    if (!parsed.refreshToken || parsed.refreshExpiresAt < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export const tokenStore = {
  get(): StoredTokens | null {
    return current;
  },
  set(tokens: StoredTokens | null): void {
    current = tokens;
    try {
      if (tokens) localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      void 0;
    }
    listeners.forEach((listener) => listener(tokens));
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }
};
