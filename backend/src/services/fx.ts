import { env } from '../config/env.js';
import { AppError } from '../errors.js';
import { convert } from '../utils/money.js';

export const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CNY', 'GHS', 'NGN', 'KES', 'INR', 'BRL', 'RWF'];

type RateCache = { rates: Record<string, number>; fetchedAt: number };
let cache: RateCache | null = null;

/** Exchange rates are always fetched from the configured provider; no rates are hardcoded. */
export async function getRates(): Promise<Record<string, number>> {
  if (cache && Date.now() - cache.fetchedAt < 60 * 60 * 1000) return cache.rates;
  try {
    const response = await fetch(env.fxApiUrl, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`FX provider returned ${response.status}`);
    const payload = (await response.json()) as { rates?: Record<string, number> };
    const rates = { USD: 1, ...(payload.rates ?? {}) };
    cache = { rates, fetchedAt: Date.now() };
    return rates;
  } catch (error) {
    if (cache) return cache.rates; // serve last known rates if provider briefly fails
    throw new AppError(503, 'Exchange rates are temporarily unavailable. Please try again.', 'FX_UNAVAILABLE', String(error));
  }
}

export async function convertAmount(amount: number, currency: string) {
  if (currency === env.defaultCurrency) return convert(amount, 1);
  const rates = await getRates();
  const rate = rates[currency];
  if (!rate) throw new AppError(400, `Unsupported currency: ${currency}`, 'UNSUPPORTED_CURRENCY');
  return convert(amount, rate);
}

export async function currencyInfo() {
  const rates = await getRates();
  return {
    base: env.defaultCurrency,
    supported: SUPPORTED_CURRENCIES.map((code) => ({ code, rate: rates[code] ?? null })),
    fetchedAt: cache?.fetchedAt ?? null,
    provider: new URL(env.fxApiUrl).host,
  };
}

export function clearRateCache() {
  cache = null;
}
