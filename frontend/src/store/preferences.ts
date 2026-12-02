import { create } from 'zustand';
import { api } from '@/services/api';

const savedLocale = localStorage.getItem('mm_locale');

interface Preferences {
  currency: string;
  country: string;
  locale: string;
  rates: Record<string, number>;
  rateSource: string | null;
  setCurrency: (currency: string) => void;
  setCountry: (country: string) => void;
  setLocale: (locale: string) => void;
  loadRates: () => Promise<void>;
}

export const usePreferences = create<Preferences>((set, get) => ({
  currency: localStorage.getItem('mm_currency') ?? 'USD',
  country: localStorage.getItem('mm_country') ?? 'US',
  locale: savedLocale === 'fr' || savedLocale === 'rw' ? savedLocale : 'en',
  rates: { USD: 1 },
  rateSource: null,
  setCurrency: (currency) => {
    localStorage.setItem('mm_currency', currency);
    set({ currency });
  },
  setCountry: (country) => {
    localStorage.setItem('mm_country', country);
    set({ country });
  },
  setLocale: (locale) => {
    localStorage.setItem('mm_locale', locale);
    set({ locale });
  },
  loadRates: async () => {
    try {
      const { data } = await api.get<{ base: string; supported: { code: string; rate: number | null }[]; provider: string }>('/currencies');
      const rates = Object.fromEntries(data.supported.filter((c) => c.rate).map((c) => [c.code, c.rate as number]));
      rates.USD = 1;
      set({ rates, rateSource: data.provider });
    } catch {
      // USD remains usable if the FX provider is unavailable.
    }
    if (get().currency === 'USD') return;
  },
}));
