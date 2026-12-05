import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Info, Loader2, PackageOpen, Star, X } from 'lucide-react';
import { money } from '@/utils/format';
import { useUIStore } from '@/store/ui';

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');
export { cx };

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'; size?: 'sm' | 'md' | 'lg'; loading?: boolean };
export function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...props }: ButtonProps) {
  const styles = {
    primary: 'bg-brand-500 text-white hover:bg-brand-600 shadow-sm',
    secondary: 'bg-ink text-white hover:bg-gray-800 dark:bg-white dark:text-ink dark:hover:bg-gray-200',
    outline: 'border border-gray-300 dark:border-gray-600 text-ink dark:text-white hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 bg-white dark:bg-gray-800',
    ghost: 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  };
  const sizes = { sm: 'h-8 px-3 text-xs', md: 'h-10 px-4 text-sm', lg: 'h-12 px-6 text-base' };
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={cx('inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400', styles[variant], sizes[size], className)}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Input({ className, label, error, ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">{label}</span>}
      <input
        {...props}
        aria-invalid={Boolean(error)}
        className={cx('w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-gray-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:bg-gray-800 dark:text-white dark:focus:ring-brand-900', error ? 'border-red-400' : 'border-gray-200 dark:border-gray-700', className)}
      />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export function Select({ className, label, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">{label}</span>}
      <select {...props} className={cx('w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white', className)}>
        {children}
      </select>
    </label>
  );
}

export function Textarea({ className, label, error, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">{label}</span>}
      <textarea {...props} className={cx('w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white', error ? 'border-red-400' : '', className)} />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export function CheckboxFallback({ checked, label, onChange }: { checked: boolean; label: string; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 rounded border-gray-300 accent-brand-500" />
      {label}
    </label>
  );
}

export function Badge({ children, tone = 'brand', className }: { children: ReactNode; tone?: 'brand' | 'green' | 'red' | 'gray' | 'yellow' | 'blue'; className?: string }) {
  const tones = {
    brand: 'bg-orange-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200',
    green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200',
    red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200',
    gray: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200',
    yellow: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
    blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200',
  };
  return <span className={cx('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold', tones[tone], className)}>{children}</span>;
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-2xl border border-gray-100 bg-white shadow-card dark:border-gray-800 dark:bg-gray-900', className)}>{children}</div>;
}

export type ResponsiveRecord = {
  id: string;
  title: ReactNode;
  subtitle?: ReactNode;
  fields: { label: string; value: ReactNode }[];
  actions?: ReactNode;
};

export function ResponsiveRecordCards({ records }: { records: ResponsiveRecord[] }) {
  return <div className="space-y-3 md:hidden">{records.map((record) => <Card key={record.id} className="min-w-0 p-4">
    <div className="min-w-0 border-b border-gray-100 pb-3 dark:border-gray-800"><p className="break-words font-semibold">{record.title}</p>{record.subtitle && <div className="mt-1 break-words text-xs text-gray-500">{record.subtitle}</div>}</div>
    <dl className="mt-3 grid min-w-0 grid-cols-2 gap-x-3 gap-y-3">{record.fields.map((field) => <div key={field.label} className="min-w-0"><dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{field.label}</dt><dd className="mt-1 break-words text-sm">{field.value}</dd></div>)}</dl>
    {record.actions && <div className="mt-3 flex flex-wrap gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">{record.actions}</div>}
  </Card>)}</div>;
}

export function Rating({ value = 0, count, size = 'sm' }: { value?: number; count?: number; size?: 'sm' | 'md' }) {
  const star = size === 'sm' ? 'h-3.5 w-3.5' : 'h-5 w-5';
  return (
    <span className="inline-flex items-center gap-1">
      <span className="flex">
        {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cx(star, i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-gray-300 dark:text-gray-600')} />)}
      </span>
      <span className="text-xs font-medium text-gray-600 dark:text-gray-300">{value.toFixed(1)}</span>
      {count !== undefined && <span className="text-xs text-gray-400">({count})</span>}
    </span>
  );
}

export function Price({ price, original, currency = 'USD', className, format }: { price: number; original?: number | null; currency?: string; className?: string; format?: (value: number) => string }) {
  const fmt = format ?? ((value: number) => money(value, currency));
  const discounted = original && original > price;
  return (
    <span className={cx('inline-flex flex-wrap items-baseline gap-2', className)}>
      <span className={cx('font-bold', discounted ? 'text-brand-600 dark:text-brand-400' : 'text-ink dark:text-white')}>{fmt(price)}</span>
      {discounted && <span className="text-xs text-gray-400 line-through">{fmt(original)}</span>}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('relative overflow-hidden rounded-lg bg-gray-200/70 dark:bg-gray-800', className)}><div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/50 to-transparent dark:via-white/5" /></div>;
}

export function ProductCardSkeleton() {
  return <div className="rounded-2xl border border-gray-100 bg-white p-3 dark:border-gray-800 dark:bg-gray-900"><Skeleton className="aspect-square w-full rounded-xl" /><Skeleton className="mt-4 h-4 w-4/5" /><Skeleton className="mt-2 h-4 w-2/5" /><Skeleton className="mt-3 h-5 w-1/2" /></div>;
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500"><Loader2 className="h-5 w-5 animate-spin text-brand-500" />{label}</div>;
}

export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50/60 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-900/50">
      <div className="mb-4 text-brand-500">{icon ?? <PackageOpen className="h-10 w-10" />}</div>
      <h3 className="text-lg font-semibold text-ink dark:text-white">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-gray-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-red-100 bg-red-50 px-6 py-10 text-center dark:border-red-900 dark:bg-red-950/30">
      <AlertCircle className="h-8 w-8 text-red-500" />
      <p className="mt-3 text-sm font-medium text-red-800 dark:text-red-200">{message}</p>
      {retry && <Button variant="outline" size="sm" className="mt-4" onClick={retry}>Try again</Button>}
    </div>
  );
}

export function SectionHeading({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex min-w-0 flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-xl font-bold tracking-tight text-ink dark:text-white sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
      </div>
      {action && <div className="w-full min-w-0 sm:w-auto">{action}</div>}
    </div>
  );
}

export function PaginationControl({ meta: pageMeta, onPage }: { meta?: { page: number; totalPages: number; total: number; limit?: number }; onPage: (page: number) => void }) {
  if (!pageMeta || pageMeta.totalPages <= 1) return null;
  const totalPages = Math.max(1, pageMeta.totalPages);
  const start = Math.max(1, Math.min(pageMeta.page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  const pages = Array.from({ length: end - start + 1 }, (_, index) => start + index);
  const limit = pageMeta.limit ?? 20;
  const firstItem = (pageMeta.page - 1) * limit + 1;
  const lastItem = Math.min(pageMeta.total, pageMeta.page * limit);
  return (
    <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
      <Button variant="outline" size="sm" disabled={pageMeta.page <= 1} onClick={() => onPage(pageMeta.page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
      {start > 1 && <><button onClick={() => onPage(1)} className="h-9 min-w-9 rounded-lg px-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800" aria-label="Page 1">1</button><span className="px-1 text-gray-400" aria-hidden="true">…</span></>}
      {pages.map((page) => <button key={page} onClick={() => onPage(page)} aria-label={`Page ${page}`} aria-current={page === pageMeta.page ? 'page' : undefined} className={cx('h-9 min-w-9 rounded-lg px-2 text-sm font-semibold', page === pageMeta.page ? 'bg-brand-500 text-white' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800')}>{page}</button>)}
      {end < totalPages && <><span className="px-1 text-gray-400" aria-hidden="true">…</span><button onClick={() => onPage(totalPages)} className="h-9 min-w-9 rounded-lg px-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800" aria-label={`Page ${totalPages}`}>{totalPages}</button></>}
      <Button variant="outline" size="sm" disabled={pageMeta.page >= pageMeta.totalPages} onClick={() => onPage(pageMeta.page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button>
      <span className="w-full pt-1 text-center text-xs text-gray-500 sm:w-auto sm:pl-2 sm:pt-0">Showing {firstItem}–{lastItem} of {pageMeta.total}</span>
    </nav>
  );
}

export function Toasts() {
  const { toasts, dismiss } = useUIStore();
  const icons = { success: CheckCircle2, error: AlertCircle, info: Info };
  return (
    <div className="fixed bottom-5 right-5 z-[100] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2" role="status" aria-live="polite">
      {toasts.map((toast) => {
        const Icon = icons[toast.type];
        return (
          <div key={toast.id} className="animate-fade-up rounded-xl border border-gray-100 bg-white p-4 shadow-hover dark:border-gray-700 dark:bg-gray-800">
            <div className="flex items-start gap-3">
              <Icon className={cx('mt-0.5 h-5 w-5 shrink-0', toast.type === 'error' ? 'text-red-500' : toast.type === 'info' ? 'text-blue-500' : 'text-emerald-500')} />
              <p className="flex-1 text-sm text-gray-800 dark:text-gray-100">{toast.message}</p>
              <button onClick={() => dismiss(toast.id)} aria-label="Dismiss notification" className="text-gray-400 hover:text-gray-700"><X className="h-4 w-4" /></button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function StatCard({ label, value, hint, icon, tone = 'brand' }: { label: string; value: string | number; hint?: string; icon?: ReactNode; tone?: 'brand' | 'green' | 'blue' | 'purple' }) {
  const tones = { brand: 'bg-orange-100 text-brand-600 dark:bg-brand-900/40', green: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40', blue: 'bg-blue-100 text-blue-600 dark:bg-blue-900/40', purple: 'bg-purple-100 text-purple-600 dark:bg-purple-900/40' };
  return (
    <Card className="min-w-0 p-3 sm:p-5">
      <div className="flex items-start justify-between">
        <span className="min-w-0 text-xs font-medium leading-4 text-gray-500 sm:text-sm">{label}</span>
        {icon && <span className={cx('shrink-0 rounded-lg p-1.5 sm:p-2', tones[tone])}>{icon}</span>}
      </div>
      <div className="mt-2 break-words text-xl font-bold leading-tight text-ink dark:text-white sm:text-2xl">{value}</div>
      {hint && <div className="mt-1 line-clamp-2 text-[11px] leading-4 text-gray-400 sm:text-xs">{hint}</div>}
    </Card>
  );
}
