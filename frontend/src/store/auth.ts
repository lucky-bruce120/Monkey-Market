import { create } from 'zustand';
import { api, configureAuth, setAccessToken } from '@/services/api';
import type { Role, User } from '@/types';

const TOKEN_KEY = 'mm_access_token';

type Session = { accessToken: string; user: User };

interface AuthState {
  user: User | null;
  token: string | null;
  ready: boolean;
  init: () => Promise<void>;
  setSession: (session: Session) => void;
  refreshMe: () => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null,
  ready: false,

  init: async () => {
    if (!get().token) return set({ ready: true });
    try {
      const { data } = await api.get<User>('/auth/me');
      set({ user: data, ready: true });
    } catch {
      setAccessToken(null);
      set({ token: null, user: null, ready: true });
    }
  },

  setSession: ({ accessToken, user }) => {
    setAccessToken(accessToken);
    set({ token: accessToken, user, ready: true });
  },

  refreshMe: async () => {
    const { data } = await api.get<User>('/auth/me');
    set({ user: data });
  },

  logout: async () => {
    try { await api.post('/auth/logout'); } catch { /* local logout still succeeds */ }
    setAccessToken(null);
    set({ token: null, user: null });
  },

  hasRole: (...roles) => Boolean(get().user && roles.includes(get().user!.role)),
}));

configureAuth(
  () => useAuthStore.getState().token,
  (token) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
    useAuthStore.setState({ token });
  },
);
