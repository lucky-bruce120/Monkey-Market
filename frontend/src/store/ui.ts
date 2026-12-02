import { create } from 'zustand';

export type Toast = { id: string; type: 'success' | 'error' | 'info'; message: string };

interface UIState {
  theme: 'light' | 'dark';
  toasts: Toast[];
  mobileMenu: boolean;
  toggleTheme: () => void;
  toast: (message: string, type?: Toast['type']) => void;
  dismiss: (id: string) => void;
  setMobileMenu: (open: boolean) => void;
}

const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('mm_theme') : null;
const initialTheme: 'light' | 'dark' = stored === 'dark' || (!stored && window.matchMedia?.('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
document.documentElement.classList.toggle('dark', initialTheme === 'dark');

export const useUIStore = create<UIState>((set, get) => ({
  theme: initialTheme,
  toasts: [],
  mobileMenu: false,
  toggleTheme: () => {
    const theme = get().theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('mm_theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    set({ theme });
  },
  toast: (message, type = 'success') => {
    const id = crypto.randomUUID();
    set({ toasts: [...get().toasts, { id, message, type }] });
    setTimeout(() => get().dismiss(id), 5000);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  setMobileMenu: (open) => set({ mobileMenu: open }),
}));
