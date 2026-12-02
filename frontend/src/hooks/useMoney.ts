import { useCallback } from 'react';
import { usePreferences } from '@/store/preferences';
import { money as format } from '@/utils/format';

/** Converts prices using provider-sourced rates (never hardcoded) and formats them. */
export function useMoney() {
  const { currency, rates } = usePreferences();
  const convert = useCallback((amount: number) => amount * (rates[currency] ?? 1), [currency, rates]);
  const formatMoney = useCallback((amount: number) => format(amount * (rates[currency] ?? 1), currency), [currency, rates]);
  return { currency, rates, convert, formatMoney };
}
