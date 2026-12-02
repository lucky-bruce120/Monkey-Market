import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { api, errorMessage, getGuestId } from '@/services/api';
import { useAuthStore } from '@/store/auth';
import { useUIStore } from '@/store/ui';
import { usePreferences } from '@/store/preferences';
import { useI18n } from '@/hooks/useI18n';
import type { User } from '@/types';
import { Button, Card, Input, Select, cx } from '@/components/ui';
import { Logo } from '@/components/Logo';

type SessionResult = { accessToken: string; user: User; devVerificationToken?: string };

const countries = ['US', 'GB', 'DE', 'FR', 'CN', 'GH', 'NG', 'KE', 'IN', 'BR', 'CA', 'AU'];
const currencies = ['USD', 'EUR', 'GBP', 'GHS', 'NGN', 'KES', 'INR', 'BRL', 'CAD', 'AUD', 'JPY'];

function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-260px)] items-center justify-center bg-gradient-to-br from-brand-50/60 via-paper to-paper px-4 py-12 dark:from-gray-900 dark:via-gray-950 dark:to-gray-950">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <Card className="p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-ink dark:text-white">{title}</h1>
          <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-6 border-t border-gray-100 pt-5 text-sm text-gray-500 dark:border-gray-800">{footer}</div>}
        </Card>
      </div>
    </div>
  );
}

function PasswordInput({ label, value, onChange, autoComplete = 'current-password' }: { label: string; value: string; onChange: (value: string) => void; autoComplete?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input label={label} type={visible ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required minLength={8} className="pr-11" />
      <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'} className="absolute bottom-2.5 right-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function AccountTypeSwitch({ active }: { active: 'customer' | 'seller' }) {
  const { t } = useI18n();
  const option = (type: 'customer' | 'seller', to: string, label: string) => (
    <Link
      to={to}
      className={cx('rounded-lg px-4 py-2 text-center text-sm font-semibold transition', active === type ? 'bg-white text-brand-700 shadow-sm dark:bg-gray-800 dark:text-brand-300' : 'text-gray-500 hover:text-ink dark:hover:text-white')}
    >
      {t(type, label)}
    </Link>
  );
  return (
    <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800/70" aria-label="Account type">
      {option('customer', '/register', 'Customer')}
      {option('seller', '/register/seller', 'Seller')}
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const setSession = useAuthStore((s) => s.setSession);
  const { toast } = useUIStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post<SessionResult>('/auth/login', { email, password, guestId: getGuestId() });
      setSession({ accessToken: data.accessToken, user: data.user });
      toast(`Welcome back, ${data.user.profile?.firstName ?? 'shopper'}!`);
      navigate(params.get('redirect') || (data.user.role === 'SELLER' ? '/seller' : ['ADMIN', 'SUPER_ADMIN'].includes(data.user.role) ? '/admin' : '/'));
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  };

  const demo = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Passw0rd!');
    setLoading(true);
    try {
      const { data } = await api.post<SessionResult>('/auth/login', { email: demoEmail, password: 'Passw0rd!', guestId: getGuestId() });
      setSession({ accessToken: data.accessToken, user: data.user });
      toast('Signed in with a demo account');
      navigate(params.get('redirect') || (['ADMIN', 'SUPER_ADMIN'].includes(data.user.role) ? '/admin' : data.user.role === 'SELLER' ? '/seller' : '/'));
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue shopping and managing your store."
      footer={<p>Don't have an account? <Link to="/register" className="font-semibold text-brand-600 hover:underline">Create one</Link> · <Link to="/forgot-password" className="text-brand-600 hover:underline">Forgot password?</Link></p>}
    >
      <form onSubmit={submit} className="space-y-4">
        <Input label="Email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
        <PasswordInput label="Password" value={password} onChange={setPassword} />
        <Button type="submit" loading={loading} className="w-full" size="lg">Sign in</Button>
      </form>
      <div className="mt-6 rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Demo accounts · Passw0rd!</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {[
            ['Customer', 'customer@monkeymarket.test'],
            ['Seller', 'seller@monkeymarket.test'],
            ['Admin', 'admin@monkeymarket.test'],
          ].map(([label, address]) => (
            <button key={address} onClick={() => void demo(address)} disabled={loading} className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-brand-400 hover:text-brand-600 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">{label}</button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const { toast } = useUIStore();
  const { currency, country, setLocale } = usePreferences();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', currency, country, locale: '' });
  const [loading, setLoading] = useState(false);
  const field = (key: keyof typeof form) => (event: { target: { value: string } }) => setForm({ ...form, [key]: event.target.value });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post<SessionResult>('/auth/register', { ...form, guestId: getGuestId() });
      setSession({ accessToken: data.accessToken, user: data.user });
      setLocale(form.locale);
      if (data.devVerificationToken) toast(`Verify your email using token ${data.devVerificationToken}`, 'info');
      else toast('Account created. Check your inbox to verify your email.');
      navigate('/');
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join Monkey Market and discover products from sellers worldwide."
      footer={<p>Already a member? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Sign in</Link> · Want to sell? <Link to="/register/seller" className="font-semibold text-brand-600 hover:underline">Open a store</Link></p>}
    >
      <AccountTypeSwitch active="customer" />
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input label="First name" value={form.firstName} onChange={field('firstName')} required minLength={2} />
          <Input label="Last name" value={form.lastName} onChange={field('lastName')} required minLength={2} />
        </div>
        <Input label="Email address" type="email" value={form.email} onChange={field('email')} autoComplete="email" required />
        <PasswordInput label="Password" value={form.password} onChange={(value) => setForm({ ...form, password: value })} autoComplete="new-password" />
        <Select label="Language" value={form.locale} onChange={field('locale')} required>
          <option value="" disabled>Choose a language</option>
          <option value="en">English</option><option value="fr">Français</option><option value="rw">Ikinyarwanda</option>
        </Select>
        <div className="grid grid-cols-2 gap-3">
          <Select label="Country" value={form.country} onChange={field('country')}>{countries.map((c) => <option key={c}>{c}</option>)}</Select>
          <Select label="Currency" value={form.currency} onChange={field('currency')}>{currencies.map((c) => <option key={c}>{c}</option>)}</Select>
        </div>
        <Button type="submit" loading={loading} size="lg" className="w-full">Create account</Button>
      </form>
    </AuthShell>
  );
}

export function SellerRegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const { toast } = useUIStore();
  const { country, setLocale } = usePreferences();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', businessName: '', storeName: '', storeSlug: '', location: '', country, locale: '' });
  const [loading, setLoading] = useState(false);
  const field = (key: keyof typeof form) => (event: { target: { value: string } }) => setForm({ ...form, [key]: event.target.value });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post<SessionResult>('/auth/register/seller', form);
      setSession({ accessToken: data.accessToken, user: data.user });
      setLocale(form.locale);
      toast('Store submitted for review. You can set up products while you wait.');
      navigate('/seller');
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Open your store"
      subtitle="Reach shoppers around the world. Low commission, powerful tools."
      footer={<p>Already selling? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Sign in</Link></p>}
    >
      <AccountTypeSwitch active="seller" />
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input label="First name" value={form.firstName} onChange={field('firstName')} required minLength={2} />
          <Input label="Last name" value={form.lastName} onChange={field('lastName')} required minLength={2} />
        </div>
        <Input label="Email address" type="email" value={form.email} onChange={field('email')} required />
        <PasswordInput label="Password" value={form.password} onChange={(value) => setForm({ ...form, password: value })} autoComplete="new-password" />
        <Select label="Language" value={form.locale} onChange={field('locale')} required>
          <option value="" disabled>Choose a language</option>
          <option value="en">English</option><option value="fr">Français</option><option value="rw">Ikinyarwanda</option>
        </Select>
        <Input label="Business name" value={form.businessName} onChange={field('businessName')} required minLength={2} />
        <Input label="Store name" value={form.storeName} onChange={field('storeName')} required minLength={2} />
        <Input label="Store URL" value={form.storeSlug} onChange={field('storeSlug')} placeholder="my-awesome-store" pattern="[a-z0-9-]+" required />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Location" value={form.location} onChange={field('location')} />
          <Select label="Country" value={form.country} onChange={field('country')}>{countries.map((c) => <option key={c}>{c}</option>)}</Select>
        </div>
        <Button type="submit" loading={loading} size="lg" className="w-full">Create store</Button>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { toast } = useUIStore();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post<{ sent: boolean; devResetToken?: string }>('/auth/forgot-password', { email });
      toast('If that account exists, a reset link has been sent.');
      if (data.devResetToken) setToken(data.devResetToken);
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Reset your password" subtitle="We'll send a secure reset link to your email." footer={<p>Remembered it? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Back to sign in</Link></p>}>
      <form onSubmit={submit} className="space-y-4">
        <Input label="Email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Button type="submit" loading={loading} size="lg" className="w-full">Send reset link</Button>
      </form>
      {token && <div className="mt-4 rounded-lg bg-brand-50 p-3 text-sm text-brand-800 dark:bg-brand-900/30 dark:text-brand-200">Development reset token: <Link className="font-mono font-bold underline" to={`/reset-password?token=${token}`}>{token}</Link></div>}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { toast } = useUIStore();
  const [token, setToken] = useState(params.get('token') ?? '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      toast('Password updated. Sign in with your new password.');
      navigate('/login');
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Choose a new password" subtitle="Use at least 8 characters." footer={<p><Link to="/login" className="font-semibold text-brand-600 hover:underline">Back to sign in</Link></p>}>
      <form onSubmit={submit} className="space-y-4">
        <Input label="Reset token" value={token} onChange={(e) => setToken(e.target.value)} required minLength={10} />
        <PasswordInput label="New password" value={password} onChange={setPassword} autoComplete="new-password" />
        <Button type="submit" loading={loading} size="lg" className="w-full">Update password</Button>
      </form>
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const { toast } = useUIStore();
  const [token, setToken] = useState(params.get('token') ?? '');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/verify-email', { token });
      setDone(true);
      toast('Email verified successfully.');
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Verify your email" subtitle="Enter the 6-digit verification code sent to your email or notification." footer={<p><Link to="/" className="font-semibold text-brand-600 hover:underline">Continue shopping</Link></p>}>
      {done ? (
        <div className="flex flex-col items-center py-6 text-center"><CheckCircle2 className="h-12 w-12 text-emerald-500" /><p className="mt-3 font-semibold">Your email is verified.</p></div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Input label="Verification code" value={token} onChange={(e) => setToken(e.target.value.replace(/\D/g, '').slice(0, 6))} required minLength={6} maxLength={6} inputMode="numeric" />
          <Button type="submit" loading={loading} size="lg" className="w-full">Verify email</Button>
        </form>
      )}
    </AuthShell>
  );
}
