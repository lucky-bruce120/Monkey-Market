import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { usePreferences } from '@/store/preferences';

export interface LanguageOption {
  code: string;
  name: string;
}

interface TranslationResponse {
  locale: string;
  languages: LanguageOption[];
  strings: Record<string, string>;
}

/** Loads backend translations for the selected language and exposes a fallback-safe `t()`. */
export function useI18n() {
  const locale = usePreferences((state) => state.locale);
  const query = useQuery({
    queryKey: ['i18n', locale],
    queryFn: async () => (await api.get<TranslationResponse>(`/i18n/${encodeURIComponent(locale)}`)).data,
    staleTime: Infinity,
    retry: false,
  });

  const t = (key: string, fallback?: string) => query.data?.strings[key] ?? fallback ?? key;
  return { t, locale, languages: query.data?.languages ?? [], isLoading: query.isLoading };
}
