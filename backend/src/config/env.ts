import { config as loadDotenv } from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
loadDotenv({ path: path.join(root, '.env') });

function str(key: string, fallback = ''): string {
  return process.env[key] ?? fallback;
}
function num(key: string, fallback: number): number {
  const value = Number(process.env[key]);
  return Number.isFinite(value) ? value : fallback;
}
function bool(key: string, fallback = false): boolean {
  const value = process.env[key];
  return value === undefined ? fallback : ['1', 'true', 'yes'].includes(value.toLowerCase());
}

export const env = {
  nodeEnv: str('NODE_ENV', 'development'),
  port: num('PORT', 4000),
  apiUrl: str('API_URL', 'http://localhost:4000'),
  webUrl: str('WEB_URL', 'http://localhost:5173'),
  jwtAccessSecret: str('JWT_ACCESS_SECRET', 'dev-access-secret-change-me-in-production'),
  jwtRefreshSecret: str('JWT_REFRESH_SECRET', 'dev-refresh-secret-change-me-in-production'),
  accessTtl: str('JWT_ACCESS_TTL', '15m'),
  refreshTtlDays: num('JWT_REFRESH_TTL_DAYS', 14),
  databaseUrl: str('DATABASE_URL', ''),
  redisUrl: str('REDIS_URL', ''),
  useMemoryStore: bool('USE_MEMORY_STORE', !process.env.DATABASE_URL),
  corsOrigins: str('CORS_ORIGINS', 'http://localhost:5173,http://localhost:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  rateLimitMax: num('RATE_LIMIT_MAX', 300),
  // Storage: local (development), cloudinary or s3 (production)
  storageDriver: str('STORAGE_DRIVER', 'local'),
  cloudinaryCloudName: str('CLOUDINARY_CLOUD_NAME'),
  cloudinaryApiKey: str('CLOUDINARY_API_KEY'),
  cloudinaryApiSecret: str('CLOUDINARY_API_SECRET'),
  s3Bucket: str('S3_BUCKET'),
  s3Region: str('S3_REGION', 'us-east-1'),
  s3AccessKey: str('S3_ACCESS_KEY_ID'),
  s3SecretKey: str('S3_SECRET_ACCESS_KEY'),
  // Payments
  stripeSecretKey: str('STRIPE_SECRET_KEY'),
  stripeWebhookSecret: str('STRIPE_WEBHOOK_SECRET'),
  paypalClientId: str('PAYPAL_CLIENT_ID'),
  paypalClientSecret: str('PAYPAL_CLIENT_SECRET'),
  paypalMode: str('PAYPAL_MODE', 'sandbox'),
  momoApiUser: str('MTN_MOMO_API_USER'),
  momoApiKey: str('MTN_MOMO_API_KEY'),
  momoSubscriptionKey: str('MTN_MOMO_SUBSCRIPTION_KEY'),
  momoBaseUrl: str('MTN_MOMO_BASE_URL', 'https://sandbox.momodeveloper.mtn.com'),
  airtelClientId: str('AIRTEL_MONEY_CLIENT_ID'),
  airtelClientSecret: str('AIRTEL_MONEY_CLIENT_SECRET'),
  airtelBaseUrl: str('AIRTEL_MONEY_BASE_URL', 'https://openapi.airtel.africa'),
  // Email & FX
  smtpUrl: str('SMTP_URL'),
  mailFrom: str('MAIL_FROM', 'Monkey Market <no-reply@monkeymarket.test>'),
  fxApiUrl: str('FX_API_URL', 'https://api.frankfurter.app/latest?from=USD'),
  defaultCurrency: str('DEFAULT_CURRENCY', 'USD'),
  taxRate: num('DEFAULT_TAX_RATE', 0),
  shippingBaseFee: num('BASE_SHIPPING_FEE', 5.99),
};

export const isProduction = env.nodeEnv === 'production';

export function assertProductionSecrets(): string[] {
  const missing: string[] = [];
  if (env.jwtAccessSecret.includes('change-me')) {
    missing.push('JWT_ACCESS_SECRET');
  }
  if (env.jwtRefreshSecret.includes('change-me')) missing.push('JWT_REFRESH_SECRET');
  if (env.useMemoryStore) missing.push('DATABASE_URL (memory store must not be used in production)');
  return missing;
}
