import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Ban, Bell, Check, CheckCheck, Heart, MapPin, MessageSquare, Package, Phone, Plus, Search, Send, ShieldCheck, Trash2, Truck, Video, X } from 'lucide-react';
import { api, errorMessage } from '@/services/api';
import { useAuthStore } from '@/store/auth';
import { usePreferences } from '@/store/preferences';
import { useUIStore } from '@/store/ui';
import { useI18n } from '@/hooks/useI18n';
import { useMoney } from '@/hooks/useMoney';
import { useWishlist } from '@/hooks/useShop';
import type { Address, Order, PaginationMeta } from '@/types';
import { date, dateTime, titleCase } from '@/utils/format';
import { ProductCard } from '@/components/ProductCard';
import { Badge, Button, Card, EmptyState, ErrorState, Input, PaginationControl, Select, Skeleton, Spinner, Textarea, cx } from '@/components/ui';

function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold tracking-tight text-ink dark:text-white sm:text-3xl">{title}</h1>{subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}</div>{action}</div>;
}

const statusTone = (status: string) => (['DELIVERED', 'PAID', 'ACTIVE', 'APPROVED'].includes(status) ? 'green' : ['CANCELLED', 'REJECTED', 'FAILED', 'SUSPENDED'].includes(status) ? 'red' : ['PENDING', 'PROCESSING', 'PENDING_VERIFICATION'].includes(status) ? 'yellow' : 'blue') as 'green' | 'red' | 'yellow' | 'blue';

export function ProfilePage() {
  const { user, refreshMe } = useAuthStore();
  const { setCurrency, setCountry } = usePreferences();
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const [profile, setProfile] = useState({
    firstName: user?.profile?.firstName ?? '', lastName: user?.profile?.lastName ?? '', phone: user?.profile?.phone ?? '',
    email: user?.email ?? '', currency: user?.profile?.currency ?? 'RWF', country: user?.profile?.country ?? 'RW', locale: user?.profile?.locale ?? 'en',
  });
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' });
  const [address, setAddress] = useState<Address>({ fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'RW' });
  const [editingAddress, setEditingAddress] = useState<string | null>(null);
  const [verificationCodeRequested, setVerificationCodeRequested] = useState(false);

  const saveProfile = useMutation({
    mutationFn: () => api.patch('/auth/profile', { firstName: profile.firstName, lastName: profile.lastName, phone: profile.phone, currency: profile.currency, country: profile.country, locale: profile.locale }),
    onSuccess: async () => { await refreshMe(); setCurrency(profile.currency); setCountry(profile.country); toast('Profile saved'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const changePassword = useMutation({
    mutationFn: () => api.post('/auth/change-password', password),
    onSuccess: () => { setPassword({ currentPassword: '', newPassword: '' }); toast('Password changed'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const addresses = useQuery({ queryKey: ['addresses'], queryFn: async () => (await api.get<Address[]>('/user/addresses')).data });
  const saveAddress = useMutation({
    mutationFn: () => editingAddress ? api.patch(`/user/addresses/${editingAddress}`, address) : api.post('/user/addresses', address),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['addresses'] }); setAddress({ fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'RW' }); setEditingAddress(null); toast('Address saved'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const deleteAddress = useMutation({
    mutationFn: (id: string) => api.delete(`/user/addresses/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['addresses'] }); toast('Address removed'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const requestVerificationCode = useMutation({
    mutationFn: () => api.post<{ sent: boolean; devVerificationCode?: string }>('/auth/request-verification-code'),
    onSuccess: (result) => {
      setVerificationCodeRequested(true);
      toast(result.data.devVerificationCode ? `Verification code: ${result.data.devVerificationCode}` : 'Verification code sent to your email');
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  const update = (key: keyof typeof profile) => (event: { target: { value: string } }) => setProfile({ ...profile, [key]: event.target.value });
  const updateAddress = (key: keyof Address) => (event: { target: { value: string } }) => setAddress({ ...address, [key]: event.target.value });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageTitle title="My profile" subtitle="Customer account · Manage your personal information, security and delivery addresses." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <div className="mb-5 flex items-center gap-3"><span className="rounded-lg bg-brand-100 p-2 text-brand-600 dark:bg-brand-900/40"><ShieldCheck className="h-5 w-5" /></span><div><h2 className="font-semibold text-ink dark:text-white">Personal details</h2><p className="text-xs text-gray-500">Your name and regional preferences.</p></div></div>
            <form onSubmit={(e) => { e.preventDefault(); saveProfile.mutate(); }} className="grid gap-4 sm:grid-cols-2">
              <Input label="First name" value={profile.firstName} onChange={update('firstName')} required minLength={2} />
              <Input label="Last name" value={profile.lastName} onChange={update('lastName')} required minLength={2} />
              <Input label="Email" value={profile.email} disabled className="opacity-60" />
              <Input label="Phone" value={profile.phone} onChange={update('phone')} />
              <Select label="Country" value={profile.country} onChange={update('country')}>{['RW', 'US', 'GB', 'DE', 'FR', 'CN', 'GH', 'NG', 'KE', 'IN', 'BR', 'CA', 'AU'].map((c) => <option key={c}>{c}</option>)}</Select>
              <Select label="Currency" value={profile.currency} onChange={update('currency')}>{['RWF', 'USD', 'EUR', 'GBP', 'GHS', 'NGN', 'KES', 'INR', 'BRL'].map((c) => <option key={c}>{c}</option>)}</Select>
              <Input label="Locale" value={profile.locale} onChange={update('locale')} />
              <div className="flex items-end"><Button type="submit" loading={saveProfile.isPending}>Save changes</Button></div>
            </form>
          </Card>
          <Card className="p-6">
            <h2 className="flex items-center gap-2 font-semibold text-ink dark:text-white"><MapPin className="h-5 w-5 text-brand-500" />Delivery addresses</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {addresses.isLoading && <Skeleton className="h-28 w-full" />}
              {addresses.data?.filter((a: any) => a.id).map((item: any) => (
                <div key={item.id} className="rounded-xl border border-gray-100 p-4 text-sm dark:border-gray-800">
                  <p className="font-semibold">{item.fullName}</p>
                  <p className="mt-1 text-gray-500">{item.line1}{item.line2 ? `, ${item.line2}` : ''}<br />{item.city}, {item.state ?? ''} {item.postalCode}<br />{item.country}</p>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => { setEditingAddress(item.id); setAddress({ fullName: item.fullName, phone: item.phone, line1: item.line1, line2: item.line2 ?? '', city: item.city, state: item.state ?? '', postalCode: item.postalCode, country: item.country }); }}>Edit</Button>
                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => deleteAddress.mutate(item.id)}><Trash2 className="h-3.5 w-3.5" />Remove</Button>
                  </div>
                </div>
              ))}
              {!addresses.isLoading && !addresses.data?.length && <p className="text-sm text-gray-500">No saved addresses yet.</p>}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); saveAddress.mutate(); }} className="mt-5 grid gap-3 border-t border-gray-100 pt-5 sm:grid-cols-2 dark:border-gray-800">
              <Input label="Full name" value={address.fullName} onChange={updateAddress('fullName')} required minLength={2} />
              <Input label="Phone" value={address.phone} onChange={updateAddress('phone')} required minLength={5} />
              <Input label="Address line 1" value={address.line1} onChange={updateAddress('line1')} required minLength={3} className="sm:col-span-2" />
              <Input label="Address line 2" value={address.line2} onChange={updateAddress('line2')} />
              <Input label="City" value={address.city} onChange={updateAddress('city')} required minLength={2} />
              <Input label="State / region" value={address.state} onChange={updateAddress('state')} />
              <div className="grid grid-cols-2 gap-3"><Input label="Postal code" value={address.postalCode} onChange={updateAddress('postalCode')} required /><Select label="Country" value={address.country} onChange={updateAddress('country')}>{['RW', 'US', 'GB', 'DE', 'FR', 'GH', 'NG', 'KE', 'IN', 'BR', 'CA', 'AU'].map((c) => <option key={c}>{c}</option>)}</Select></div>
              <div className="flex items-end gap-2"><Button type="submit" loading={saveAddress.isPending}><Plus className="h-4 w-4" />{editingAddress ? 'Update address' : 'Add address'}</Button>{editingAddress && <Button type="button" variant="ghost" onClick={() => setEditingAddress(null)}>Cancel</Button>}</div>
            </form>
          </Card>
        </div>
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="font-semibold text-ink dark:text-white">Account</h2>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Role</span><Badge tone="brand">{user?.role}</Badge></div>
              <div className="flex justify-between"><span className="text-gray-500">Status</span><Badge tone="green">{user?.status}</Badge></div>
              <div className="flex justify-between"><span className="text-gray-500">Email status</span><span className={cx('font-medium', user?.emailVerified ? 'text-emerald-600' : 'text-amber-600')}>{user?.emailVerified ? 'Verified' : 'Not verified'}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Member since</span><span>{date(user?.createdAt)}</span></div>
            </div>
            {!user?.emailVerified && <Link to={`/verify-email?token=${encodeURIComponent(localStorage.getItem('mm_verify_token') ?? '')}`} className="mt-4 block text-sm text-brand-600 hover:underline">Verify your email</Link>}
          </Card>
          <Card className="p-6">
            <h2 className="font-semibold text-ink dark:text-white">Change password</h2>
            <form onSubmit={(e) => { e.preventDefault(); changePassword.mutate(); }} className="mt-4 space-y-3">
              <Input label="Current password" type="password" value={password.currentPassword} onChange={(e) => setPassword({ ...password, currentPassword: e.target.value })} required />
              <Input label="New password" type="password" value={password.newPassword} onChange={(e) => setPassword({ ...password, newPassword: e.target.value })} required minLength={8} />
              <Button type="submit" loading={changePassword.isPending}>Update password</Button>
            </form>
          </Card>
          <Card className="p-6">
            <h2 className="font-semibold text-ink dark:text-white">Verification code</h2>
            <p className="mt-1 text-sm text-gray-500">Request a verification code to be sent to your email.</p>
            <div className="mt-4 flex gap-2">
              <Button loading={requestVerificationCode.isPending} onClick={() => requestVerificationCode.mutate()}>{verificationCodeRequested ? 'Request new code' : 'Request verification code'}</Button>
              {verificationCodeRequested && <Button variant="outline" size="sm" onClick={() => setVerificationCodeRequested(false)}>Cancel</Button>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function OrdersPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const { formatMoney } = useMoney();
  const orders = useQuery({
    queryKey: ['orders', page, status],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (status) params.set('status', status);
      const response = await api.get<Order[]>('/orders?' + params.toString());
      return { items: response.data, meta: response.meta as PaginationMeta };
    },
    refetchInterval: 15000,
  });
  const cancel = useMutation({
    mutationFn: (id: string) => api.post(`/orders/${id}/cancel`, { reason: 'Cancelled by customer' }),
    onSuccess: () => orders.refetch(),
  });
  const { toast } = useUIStore();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageTitle title="My orders" subtitle="Track purchases, view invoices and request support." action={<Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'].map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</Select>} />
      {orders.isLoading ? <Spinner /> : orders.isError ? <ErrorState message={errorMessage(orders.error)} retry={() => void orders.refetch()} /> : !orders.data?.items.length ? (
        <EmptyState title="No orders yet" description="Your purchases will appear here." action={<Link to="/shop"><Button>Start shopping</Button></Link>} icon={<Package className="h-10 w-10" />} />
      ) : (
        <div className="space-y-4">
          {orders.data.items.map((order) => (
            <Card key={order.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4 dark:border-gray-800">
                <div><p className="font-semibold text-ink dark:text-white">Order {order.orderNumber}</p><p className="text-xs text-gray-400">Placed {dateTime(order.createdAt)} Â· {order.itemCount ?? order.items?.length ?? 0} items</p></div>
                <div className="flex items-center gap-2"><Badge tone={statusTone(order.paymentStatus)}>{titleCase(order.paymentStatus)}</Badge><Badge tone={statusTone(order.status)}>{titleCase(order.status)}</Badge></div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  {order.items?.slice(0, 4).map((item) => <img key={item.id} src={item.imageUrl || '/placeholder-product.svg'} alt={item.nameSnapshot} className="h-12 w-12 rounded-lg border border-gray-100 object-cover dark:border-gray-800" />)}
                  <div><p className="text-sm font-bold text-ink dark:text-white">{formatMoney(order.total)}</p><p className="text-xs text-gray-400">{order.currency} Â· {titleCase(order.deliveryMethod)}</p></div>
                </div>
                <div className="flex gap-2">
                  <Link to={`/orders/${order.id}`}><Button variant="outline" size="sm">View details</Button></Link>
                  <Link to={`/track-order/${order.id}`}><Button variant="ghost" size="sm"><Truck className="h-4 w-4" />Track</Button></Link>
                  {['PENDING', 'PROCESSING'].includes(order.status) && <Button variant="ghost" size="sm" className="text-red-600" loading={cancel.isPending} onClick={() => { if (confirm('Cancel this order?')) { cancel.mutate(order.id, { onSuccess: () => toast('Order cancelled') }); } }}>Cancel</Button>}
                </div>
              </div>
            </Card>
          ))}
          <PaginationControl meta={orders.data.meta} onPage={setPage} />
        </div>
      )}
    </div>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  const { formatMoney } = useMoney();
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const order = useQuery({ queryKey: ['order', id], enabled: Boolean(id), queryFn: async () => (await api.get<Order>(`/orders/${id}`)).data, refetchInterval: 15000 });
  const refund = useMutation({
    mutationFn: (reason: string) => api.post(`/orders/${id}/refund`, { reason }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['order', id] }); toast('Refund requested'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  if (order.isLoading) return <Spinner />;
  if (order.isError || !order.data) return <ErrorState message={errorMessage(order.error)} />;
  const current = order.data;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link to="/orders" className="text-sm text-brand-600 hover:underline">Back to orders</Link>
      <PageTitle title={`Order ${current.orderNumber}`} subtitle={`Placed ${dateTime(current.createdAt)}`} action={<Badge tone={statusTone(current.status)}>{titleCase(current.status)}</Badge>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <h2 className="font-semibold">Items</h2>
            <div className="mt-4 divide-y divide-gray-100 dark:divide-gray-800">
              {current.items?.map((item) => (
                <div key={item.id} className="flex gap-4 py-4 first:pt-0">
                  <img src={item.imageUrl || '/placeholder-product.svg'} alt={item.nameSnapshot} className="h-16 w-16 rounded-lg border border-gray-100 object-cover dark:border-gray-800" />
                  <div className="flex-1"><p className="font-medium">{item.nameSnapshot}</p><p className="text-xs text-gray-400">SKU {item.sku} Â· Qty {item.quantity}</p></div>
                  <p className="font-semibold">{formatMoney(item.lineTotal)}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2 border-t border-gray-100 pt-4 text-sm dark:border-gray-800">
              <div className="flex justify-between text-gray-500"><span>Subtotal</span><span>{formatMoney(current.subtotal)}</span></div>
              <div className="flex justify-between text-gray-500"><span>Discount</span><span>âˆ’{formatMoney(current.discount)}</span></div>
              <div className="flex justify-between text-gray-500"><span>Shipping</span><span>{formatMoney(current.shipping)}</span></div>
              <div className="flex justify-between text-gray-500"><span>Tax</span><span>{formatMoney(current.tax)}</span></div>
              <div className="flex justify-between text-base font-bold"><span>Total</span><span>{formatMoney(current.total)}</span></div>
            </div>
          </Card>
          <Card className="p-6">
            <h2 className="font-semibold">Payments & refunds</h2>
            <div className="mt-4 space-y-2 text-sm">
              {current.payments?.map((payment) => <div key={payment.id} className="flex justify-between"><span className="text-gray-500">{payment.provider} Â· {payment.providerPaymentId ?? 'â€”'}</span><Badge tone={statusTone(payment.status)}>{titleCase(payment.status)}</Badge></div>)}
              {current.refunds?.map((refundItem) => <div key={refundItem.id} className="flex justify-between"><span className="text-gray-500">Refund {formatMoney(refundItem.amount)}</span><Badge tone={statusTone(refundItem.status)}>{titleCase(refundItem.status)}</Badge></div>)}
              {!current.payments?.length && !current.refunds?.length && <p className="text-gray-500">No payment records yet.</p>}
            </div>
            {current.paymentStatus === 'PAID' && !current.refunds?.length && <Button variant="outline" size="sm" className="mt-4" onClick={() => { if (confirm('Request a refund for this order?')) refund.mutate('Customer requested a refund'); }}>Request refund</Button>}
          </Card>
        </div>
        <div className="space-y-6">
          <Card className="p-6"><h2 className="font-semibold">Shipping address</h2><p className="mt-3 text-sm leading-relaxed text-gray-600 dark:text-gray-300">{current.shippingAddress.fullName}<br />{current.shippingAddress.line1}<br />{current.shippingAddress.city}, {current.shippingAddress.state ?? ''} {current.shippingAddress.postalCode}<br />{current.shippingAddress.country}<br />{current.shippingAddress.phone}</p><Link to={`/track-order/${current.id}`} className="mt-4 inline-flex text-sm font-semibold text-brand-600 hover:underline">Track shipment â†’</Link></Card>
          <Card className="p-6"><h2 className="font-semibold">Order details</h2><div className="mt-3 space-y-2 text-sm"><div className="flex justify-between"><span className="text-gray-500">Payment</span><span>{titleCase(current.paymentMethod)}</span></div><div className="flex justify-between"><span className="text-gray-500">Delivery</span><span>{titleCase(current.deliveryMethod)}</span></div>{current.couponCode && <div className="flex justify-between"><span className="text-gray-500">Coupon</span><span>{current.couponCode}</span></div>}{current.notes && <p className="pt-2 text-gray-500">â€œ{current.notes}â€</p>}</div><Button variant="outline" size="sm" className="mt-4" onClick={() => navigate('/contact')}>Contact support</Button></Card>
        </div>
      </div>
    </div>
  );
}

export function TrackOrderPage() {
  const { id } = useParams();
  const tracking = useQuery({ queryKey: ['tracking', id], enabled: Boolean(id), queryFn: async () => (await api.get<{ order: Order; steps: { key: string; label: string; done: boolean }[]; shipments: any[] }>(`/orders/${id}/tracking`)).data, refetchInterval: 15000 });
  if (tracking.isLoading) return <Spinner />;
  if (tracking.isError || !tracking.data) return <ErrorState message={errorMessage(tracking.error)} />;
  const { order: current, steps, shipments } = tracking.data;
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageTitle title={`Tracking Â· ${current.orderNumber}`} subtitle="Follow your order from confirmation to delivery." />
      <Card className="p-6">
        <ol className="relative ml-3 border-l-2 border-gray-100 dark:border-gray-800">
          {steps.map((step) => (
            <li key={step.key} className="mb-8 ml-6 last:mb-0">
              <span className={cx('absolute -left-[13px] flex h-6 w-6 items-center justify-center rounded-full border-2', step.done ? 'border-brand-500 bg-brand-500 text-white' : 'border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900')}>{step.done && <Check className="h-3.5 w-3.5" />}</span>
              <p className={cx('font-medium', !step.done && 'text-gray-400')}>{step.label}</p>
              <p className="text-xs text-gray-400">{titleCase(step.key)}</p>
            </li>
          ))}
        </ol>
      </Card>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {shipments.map((shipment) => (
          <Card key={shipment.id} className="p-5"><div className="flex items-center gap-2"><Truck className="h-5 w-5 text-brand-500" /><p className="font-semibold">{shipment.provider}</p></div><p className="mt-2 text-sm text-gray-500">Tracking number: <span className="font-mono font-medium text-ink dark:text-white">{shipment.trackingNumber ?? 'Pending'}</span></p><p className="mt-1 text-sm text-gray-500">Estimated delivery: {date(shipment.estimatedDelivery)}</p><Badge className="mt-3" tone={statusTone(shipment.status)}>{titleCase(shipment.status)}</Badge></Card>
        ))}
      </div>
    </div>
  );
}

export function WishlistPage() {
  const { data, isLoading, isError, refetch } = useWishlist();
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: (productId: string) => api.post(`/user/wishlist/${productId}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['wishlist'] }); toast('Removed from wishlist', 'info'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const items = data?.filter((item) => item.product) ?? [];
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageTitle title="My wishlist" subtitle={`${items.length} saved ${items.length === 1 ? 'product' : 'products'}`} />
      {isLoading ? <Spinner /> : isError ? <ErrorState message="Could not load your wishlist" retry={() => void refetch()} /> : !items.length ? (
        <EmptyState title="Your wishlist is empty" description="Tap the heart on a product to save it for later." action={<Link to="/shop"><Button>Browse products</Button></Link>} icon={<Heart className="h-10 w-10" />} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((item) => <div key={item.id} className="relative"><ProductCard product={item.product!} compact /><Button variant="ghost" size="sm" className="absolute right-2 top-2 rounded-full bg-white/90 p-2 text-red-500 shadow-sm" aria-label="Remove from wishlist" onClick={() => remove.mutate(item.productId)}><Trash2 className="h-4 w-4" /></Button></div>)}
        </div>
      )}
    </div>
  );
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const notifications = useQuery({ queryKey: ['notifications', 'all'], queryFn: async () => (await api.get<any[]>('/user/notifications?limit=100')).data });
  const markRead = useMutation({
    mutationFn: (id: string) => api.patch(`/user/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
  const markAll = useMutation({
    mutationFn: () => api.patch('/user/notifications/read-all'),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['notifications'] }); toast('All notifications marked as read'); },
  });
  const [selectedNotification, setSelectedNotification] = useState<any | null>(null);

  const openNotification = async (item: any) => {
    setSelectedNotification(item);
    if (!item.isRead) await markRead.mutateAsync(item.id);
    const data = item.data ?? {};
    if (item.type === 'VERIFICATION') {
      return;
    } else if (data.orderId) navigate(`/orders/${encodeURIComponent(data.orderId)}`);
    else if (data.fromId && data.productId) navigate(`/messages?to=${encodeURIComponent(data.fromId)}&product=${encodeURIComponent(data.productId)}`);
    else if (data.sellerId) navigate('/seller');
  };
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageTitle title="Notifications" subtitle="Order updates and store announcements." action={<Button variant="outline" size="sm" onClick={() => markAll.mutate()}>Mark all read</Button>} />
      {notifications.isLoading ? <Spinner /> : !notifications.data?.length ? <EmptyState title="Nothing new" description="Your notifications will appear here." icon={<Bell className="h-10 w-10" />} /> : (
        <div className="space-y-3">
          {notifications.data.map((item) => (
            <div key={item.id} role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') void openNotification(item); }} onClick={() => void openNotification(item)} className={cx('flex cursor-pointer items-start gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-card dark:border-gray-800 dark:bg-gray-900', !item.isRead && 'border-brand-200 bg-brand-50/40 dark:border-brand-900 dark:bg-brand-950/20')}>
              <span className="mt-0.5 rounded-lg bg-gray-50 p-2 text-brand-500 shadow-sm dark:bg-gray-800"><Bell className="h-4 w-4" /></span>
              <div className="flex-1"><p className="font-semibold">{item.title}</p><p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{item.body}</p><p className="mt-2 text-xs text-gray-400">{dateTime(item.createdAt)}</p></div>
              {!item.isRead && <Button size="sm" variant="ghost" onClick={(event) => { event.stopPropagation(); markRead.mutate(item.id); }}>Mark read</Button>}
            </div>
          ))}
        </div>
      )}
      {selectedNotification && <Card className="mb-4 p-5"><p className="font-semibold">{selectedNotification.title}</p><p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{selectedNotification.body}</p>{selectedNotification.type === 'VERIFICATION' && selectedNotification.data?.verificationCode && <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-brand-50 p-4 dark:bg-brand-950/30"><div><p className="text-xs font-semibold uppercase text-brand-600">Verification code</p><p className="mt-1 font-mono text-2xl font-bold tracking-[0.35em]">{selectedNotification.data.verificationCode}</p></div><Button size="sm" onClick={() => navigate(`/verify-email?token=${encodeURIComponent(selectedNotification.data.verificationCode)}`)}>Use code</Button></div>}</Card>}
    </div>
  );
}

interface ChatThread {
  id: string;
  otherUserId: string;
  otherName: string;
  otherRole: string;
  storeName: string | null;
  product: { id: string; name: string; slug: string; imageUrl: string | null; price: number; sellerId: string } | null;
  lastMessage: string;
  lastMessageAt: string;
  lastFromMe: boolean;
  unreadCount: number;
}

interface ChatConversation {
  other: { id: string; name: string; role: string; storeName: string | null; storeSlug: string | null };
  product: { id: string; name: string; slug: string; imageUrl: string | null; price: number } | null;
  messages: { id: string; body: string; subject: string; createdAt: string; isRead: boolean; fromMe: boolean; fromName: string }[];
}

export function MessagesPage() {
  const { user } = useAuthStore();
  const { toast } = useUIStore();
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState('');
  const [selectedMessages, setSelectedMessages] = useState<string[]>([]);
  const [blocked, setBlocked] = useState(false);
  const [threadSearch, setThreadSearch] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const to = params.get('to') ?? '';
  const productId = params.get('product') ?? '';

  const threads = useQuery({
    queryKey: ['chat-threads'],
    queryFn: async () => (await api.get<ChatThread[]>('/user/chat/threads')).data,
    refetchInterval: 5000,
  });
  const conversation = useQuery({
    queryKey: ['chat', to, productId],
    enabled: Boolean(to),
    queryFn: async () => {
      const suffix = productId ? `?productId=${encodeURIComponent(productId)}` : '';
      return (await api.get<ChatConversation>(`/user/chat/${encodeURIComponent(to)}${suffix}`)).data;
    },
    refetchInterval: to ? 3000 : false,
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [conversation.data?.messages.length, to]);

  const send = useMutation({
    mutationFn: (body: string) => api.post(`/user/chat/${encodeURIComponent(to)}`, { body, ...(productId ? { productId } : {}) }),
    onSuccess: () => {
      setDraft('');
      void queryClient.invalidateQueries({ queryKey: ['chat', to, productId] });
      void queryClient.invalidateQueries({ queryKey: ['chat-threads'] });
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  const selectThread = (thread: ChatThread) => {
    setParams({ to: thread.otherUserId, ...(thread.product ? { product: thread.product.id } : {}) });
  };

  const visibleThreads = (threads.data ?? []).filter((thread) =>
    (!unreadOnly || thread.unreadCount > 0)
    && `${thread.otherName} ${thread.storeName ?? ''} ${thread.lastMessage}`.toLowerCase().includes(threadSearch.trim().toLowerCase()),
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!to || !draft.trim()) return;
    send.mutate(draft.trim());
  };

  return (
    <div className="mx-auto w-full max-w-[1500px] px-2 py-3 sm:px-5 sm:py-5">
      <div className="grid h-[min(78vh,820px)] min-h-[500px] overflow-hidden rounded-2xl border border-[#26343b] bg-[#111b21] text-white shadow-xl md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[350px_minmax(0,1fr)]">
        <aside className={cx('min-h-0 flex-col border-r border-[#26343b] bg-[#111b21] md:flex', to ? 'hidden' : 'flex')}>
          <div className="flex items-center justify-between px-4 py-4"><h1 className="text-xl font-bold">{t('messages', 'Messages')}</h1><span className="text-xs text-[#aebac1]">{threads.data?.length ?? 0} chats</span></div>
          <div className="px-3 pb-3">
            <label className="flex items-center gap-3 rounded-xl bg-[#202c33] px-3 py-2.5 text-[#aebac1]"><Search className="h-4 w-4 shrink-0" /><input value={threadSearch} onChange={(event) => setThreadSearch(event.target.value)} placeholder="Search conversations" className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-[#8696a0]" /></label>
            <div className="mt-3 flex gap-2"><button onClick={() => setUnreadOnly(false)} className={cx('rounded-full px-3 py-1.5 text-xs font-medium', !unreadOnly ? 'bg-[#005c4b] text-white' : 'bg-[#202c33] text-[#c7d1d5]')}>All</button><button onClick={() => setUnreadOnly(true)} className={cx('rounded-full px-3 py-1.5 text-xs font-medium', unreadOnly ? 'bg-[#005c4b] text-white' : 'bg-[#202c33] text-[#c7d1d5]')}>Unread</button>{threads.isFetching && <span className="ml-auto self-center"><Spinner /></span>}</div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto border-t border-[#26343b]">
            {threads.isLoading ? <div className="space-y-3 p-4"><Skeleton className="h-16" /><Skeleton className="h-16" /></div> : !threads.data?.length ? <div className="p-5 text-center"><p className="font-medium">No conversations yet</p><p className="mt-2 text-sm text-[#aebac1]">{user?.role === 'SELLER' ? 'Customer questions will appear here.' : 'Open a product and message its seller to start a chat.'}</p></div> : !visibleThreads.length ? <p className="p-5 text-sm text-[#aebac1]">No matching conversations.</p> : visibleThreads.map((thread) => {
              const active = thread.otherUserId === to && thread.product?.id === productId;
              return <button key={thread.id} onClick={() => selectThread(thread)} className={cx('flex w-full items-center gap-3 border-b border-[#202c33] px-4 py-3 text-left transition hover:bg-[#202c33]', active && 'bg-[#202c33]')}>
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#32434b] text-sm font-semibold text-[#d9e2e5]">{thread.product?.imageUrl ? <img src={thread.product.imageUrl} alt="" className="h-full w-full object-cover" /> : thread.otherName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</div>
                <div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><p className="truncate text-sm font-medium">{thread.otherName}</p><span className="shrink-0 text-[11px] text-[#8696a0]">{date(thread.lastMessageAt)}</span></div><p className="truncate text-xs text-[#8696a0]">{thread.product?.name ?? thread.storeName ?? t(thread.otherRole === 'SELLER' ? 'seller' : 'customer', thread.otherRole)}</p><div className="mt-1 flex items-center justify-between gap-2"><p className="truncate text-xs text-[#aebac1]">{thread.lastFromMe ? 'You: ' : ''}{thread.lastMessage}</p>{thread.unreadCount > 0 && <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#00a884] px-1 text-[10px] font-bold text-[#111b21]">{thread.unreadCount}</span>}</div></div>
              </button>;
            })}
          </div>
        </aside>
        <section className={cx('min-h-0 flex-col bg-[#0b141a]', to ? 'flex' : 'hidden md:flex')}>
          {!to ? <div className="flex flex-1 items-center justify-center px-6 text-center"><div><MessageSquare className="mx-auto h-12 w-12 text-[#8696a0]" /><h2 className="mt-4 text-lg font-semibold">Select a conversation</h2><p className="mt-2 text-sm text-[#8696a0]">Your chats with customers and sellers appear here.</p></div></div> : conversation.isLoading ? <div className="flex flex-1 items-center justify-center"><Spinner /></div> : conversation.isError || !conversation.data ? <div className="flex flex-1 items-center justify-center"><ErrorState message={errorMessage(conversation.error)} retry={() => void conversation.refetch()} /></div> : <>
            <header className="flex min-w-0 items-center gap-2 border-b border-[#26343b] bg-[#202c33] px-3 py-3 sm:gap-3 sm:px-5">
              <button type="button" aria-label="Back to conversations" onClick={() => setParams({}, { replace: true })} className="rounded-full p-2 text-[#aebac1] hover:bg-[#2a3942] md:hidden"><ArrowLeft className="h-5 w-5" /></button>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#43545d] text-sm font-semibold text-white">{conversation.data.product?.imageUrl ? <img src={conversation.data.product.imageUrl} alt="" className="h-full w-full object-cover" /> : conversation.data.other.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</div>
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{conversation.data.other.name}</p><p className="truncate text-xs text-[#aebac1]">{conversation.data.other.storeName ?? (conversation.data.other.role === 'SELLER' ? 'Seller' : 'Customer')}{conversation.data.product ? ` · ${conversation.data.product.name}` : ''}</p></div>
              {conversation.data.product && <Link to={`/product/${conversation.data.product.slug}`} className="hidden shrink-0 text-xs font-medium text-[#53bdeb] hover:underline sm:block">View product</Link>}
              <button type="button" aria-label="Start voice call" onClick={() => toast('Voice call started', 'info')} className="rounded-full p-2 text-[#aebac1] hover:bg-[#2a3942]"><Phone className="h-4 w-4" /></button>
              <button type="button" aria-label="Start video call" onClick={() => toast('Video call started', 'info')} className="hidden rounded-full p-2 text-[#aebac1] hover:bg-[#2a3942] sm:block"><Video className="h-4 w-4" /></button>
              <button type="button" aria-label={blocked ? 'Unblock conversation' : 'Block conversation'} onClick={() => { setBlocked((value) => !value); toast(blocked ? 'Conversation unblocked' : 'Conversation blocked', 'info'); }} className={cx('hidden rounded-full p-2 sm:block', blocked ? 'text-[#00a884]' : 'text-[#aebac1] hover:bg-[#2a3942]')}><Ban className="h-4 w-4" /></button>
              <button type="button" aria-label="Close conversation" onClick={() => setParams({}, { replace: true })} className="rounded-full p-2 text-[#aebac1] hover:bg-[#2a3942]"><X className="h-4 w-4" /></button>
            </header>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 sm:p-6" style={{ backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(134,150,160,.07) 1px, transparent 1.5px), radial-gradient(circle at 70% 65%, rgba(134,150,160,.06) 1px, transparent 1.5px)', backgroundSize: '34px 34px, 46px 46px' }}>
              {!conversation.data.messages.length && <p className="mx-auto my-8 w-fit rounded-lg bg-[#182229] px-4 py-2 text-center text-xs text-[#c7d1d5]">No messages yet. Say hello!</p>}
              {conversation.data.messages.map((message) => <div key={message.id} className={cx('flex', message.fromMe ? 'justify-end' : 'justify-start')}><div onClick={() => setSelectedMessages((ids) => ids.includes(message.id) ? ids.filter((id) => id !== message.id) : [...ids, message.id])} className={cx('max-w-[88%] cursor-pointer rounded-xl px-3 py-2 text-sm shadow-sm sm:max-w-[75%]', selectedMessages.includes(message.id) && 'ring-2 ring-[#53bdeb]', message.fromMe ? 'rounded-tr-sm bg-[#005c4b] text-white' : 'rounded-tl-sm bg-[#202c33] text-[#e9edef]')}><p className="whitespace-pre-wrap break-words">{message.body}</p><p className={cx('mt-1 flex items-center justify-end gap-1 text-[10px]', message.fromMe ? 'text-[#b5d8cf]' : 'text-[#8696a0]')}>{dateTime(message.createdAt)}{message.fromMe && (message.isRead ? <CheckCheck className="h-3 w-3 text-[#53bdeb]" /> : <Check className="h-3 w-3" />)}</p></div></div>)}
              <div ref={endRef} />
            </div>
            <form onSubmit={submit} className="flex items-end gap-2 border-t border-[#26343b] bg-[#202c33] p-3 sm:gap-3 sm:px-5 sm:py-4"><div className="min-w-0 flex-1"><Textarea value={draft} onChange={(event) => setDraft(event.target.value)} rows={1} minLength={2} required placeholder="Type a message" className="max-h-28 min-h-11 resize-y rounded-3xl border-0 bg-[#2a3942] px-4 py-3 text-white placeholder:text-[#8696a0] focus:ring-0" /></div><Button type="submit" loading={send.isPending} disabled={!draft.trim()} aria-label={t('send', 'Send')} className="h-11 w-11 shrink-0 rounded-full bg-[#00a884] p-0 text-[#10231d] hover:bg-[#06cf9b]"><Send className="h-4 w-4" /></Button></form>
          </>}
        </section>
      </div>
    </div>
  );
}
