import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, BadgeDollarSign, Ban, CheckCircle2, ClipboardList, FileBarChart, Flag, LayoutGrid, Package, Plus, RotateCcw, Settings, ShieldCheck, Store, Tag, Trash2, Users, Wallet } from 'lucide-react';
import { api, errorMessage } from '@/services/api';
import { useUIStore } from '@/store/ui';
import { useAuthStore } from '@/store/auth';
import { useMoney } from '@/hooks/useMoney';
import type { AdminDashboard, Category, PaginationMeta, Product, Seller, User } from '@/types';
import { date, dateTime, titleCase } from '@/utils/format';
import { Badge, Button, Card, EmptyState, ErrorState, Input, PaginationControl, ResponsiveRecordCards, SectionHeading, Select, Spinner, StatCard, Textarea, cx } from '@/components/ui';

const nav = [
  { to: '/admin', label: 'Overview', icon: ClipboardList, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/sellers', label: 'Sellers', icon: Store },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: LayoutGrid },
  { to: '/admin/brands', label: 'Brands', icon: Flag },
  { to: '/admin/coupons', label: 'Coupons', icon: Tag },
  { to: '/admin/promotions', label: 'Promotions', icon: BadgeDollarSign },
  { to: '/admin/refunds', label: 'Refunds', icon: RotateCcw },
  { to: '/admin/reports', label: 'Reports', icon: FileBarChart },
  { to: '/admin/logs', label: 'Audit logs', icon: Activity },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout() {
  return (
    <div className="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-8 sm:px-6">
      <div className="mb-6"><p className="text-xs font-semibold uppercase tracking-widest text-brand-500">Administration</p><h1 className="text-2xl font-bold text-ink dark:text-white sm:text-3xl">Marketplace control center</h1><p className="mt-1 text-sm text-gray-500">Moderation, finance, configuration and security audit trail.</p></div>
      <div className="grid w-full min-w-0 gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="w-full min-w-0 lg:sticky lg:top-32 lg:self-start">
          <nav className="grid w-full min-w-0 max-w-full grid-cols-2 gap-1 rounded-xl border border-gray-100 bg-white p-2 shadow-card sm:grid-cols-3 lg:flex lg:flex-col dark:border-gray-800 dark:bg-gray-900" aria-label="Admin navigation">
            {nav.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => cx('flex min-w-0 items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium transition sm:px-3 sm:text-sm', isActive ? 'bg-ink text-white dark:bg-white dark:text-ink' : 'text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800')}><Icon className="h-4 w-4 shrink-0" /><span className="min-w-0 break-words">{label}</span></NavLink>)}
          </nav>
        </aside>
        <div className="min-w-0"><Outlet /></div>
      </div>
    </div>
  );
}

export function AdminOverview() {
  const { formatMoney } = useMoney();
  const dashboard = useQuery({ queryKey: ['admin-dashboard'], queryFn: async () => (await api.get<AdminDashboard>('/admin/dashboard')).data, refetchInterval: 15000 });
  if (dashboard.isLoading) return <Spinner />;
  if (dashboard.isError || !dashboard.data) return <ErrorState message={errorMessage(dashboard.error)} retry={() => void dashboard.refetch()} />;
  const { stats, sales, orderStatus, recentOrders, pendingSellersList, topProducts } = dashboard.data;
  const max = Math.max(1, ...sales.map((s) => s.revenue));
  return (
    <div className="space-y-6">
      <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Gross revenue" value={formatMoney(stats.revenue ?? 0)} hint={`${stats.commission ?? 0} commission`} icon={<Wallet className="h-5 w-5" />} />
        <StatCard label="Orders" value={stats.orders ?? 0} hint={`${stats.pendingOrders ?? 0} need attention`} icon={<ClipboardList className="h-5 w-5" />} tone="blue" />
        <StatCard label="Customers" value={stats.customers ?? 0} hint={`${stats.sellers ?? 0} sellers`} icon={<Users className="h-5 w-5" />} tone="purple" />
        <StatCard label="Catalogue" value={stats.products ?? 0} hint={`${stats.activeCoupons ?? 0} active coupons`} icon={<Package className="h-5 w-5" />} tone="green" />
      </div>
      {(stats.pendingSellers ?? 0) > 0 && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200"><strong>{stats.pendingSellers}</strong> seller applications are waiting for review. <Link to="/admin/sellers" className="font-semibold underline">Review now →</Link></div>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6"><SectionHeading title="Revenue · last 14 days" subtitle="Paid payments" /><div className="flex h-48 items-end gap-1">{sales.map((point) => <div key={point.date} className="group flex flex-1 flex-col items-center justify-end gap-1" title={`${point.date}: ${formatMoney(point.revenue)}`}><div className="w-full rounded-t bg-gradient-to-t from-brand-500 to-brand-300" style={{ height: `${Math.max(3, (point.revenue / max) * 100)}%` }} /><span className="text-[9px] text-gray-400">{point.date.slice(8)}</span></div>)}</div></Card>
        <Card className="p-6"><SectionHeading title="Order pipeline" subtitle="Current status distribution" /><div className="space-y-3">{orderStatus.map((row) => <div key={row.status}><div className="mb-1 flex justify-between text-xs"><span className="text-gray-500">{titleCase(row.status)}</span><span className="font-semibold">{row.count}</span></div><div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800"><div className="h-2 rounded-full bg-brand-500" style={{ width: `${Math.min(100, (row.count / Math.max(1, stats.orders)) * 100)}%` }} /></div></div>)}</div></Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6"><SectionHeading title="Recent orders" action={<Link to="/admin/reports" className="text-sm font-semibold text-brand-600 hover:underline">Reports</Link>} /><div className="space-y-3">{recentOrders.map((order) => <div key={order.id} className="flex items-center justify-between border-b border-gray-100 pb-3 last:border-0 dark:border-gray-800"><div><p className="text-sm font-semibold">{order.orderNumber}</p><p className="text-xs text-gray-400">{dateTime(order.createdAt)}</p></div><div className="text-right"><p className="text-sm font-bold">{formatMoney(order.total)}</p><Badge tone={order.status === 'DELIVERED' ? 'green' : 'yellow'}>{titleCase(order.status)}</Badge></div></div>)}{!recentOrders.length && <p className="text-sm text-gray-500">No orders yet.</p>}</div></Card>
        <Card className="p-6"><SectionHeading title="Pending sellers" action={<Link to="/admin/sellers" className="text-sm font-semibold text-brand-600 hover:underline">Manage</Link>} /><div className="space-y-3">{pendingSellersList.length ? pendingSellersList.map((seller) => <div key={seller.id} className="flex items-center justify-between"><div><p className="text-sm font-semibold">{seller.store?.name ?? seller.businessName}</p><p className="text-xs text-gray-400">{seller.user?.email ?? '—'}</p></div><Link to="/admin/sellers"><Button size="sm" variant="outline">Review</Button></Link></div>) : <p className="text-sm text-gray-500">All applications reviewed.</p>}</div></Card>
      </div>
      <Card className="p-6"><SectionHeading title="Top products" /><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{topProducts.map((product) => <div key={product.id} className="flex items-center gap-3 rounded-lg border border-gray-100 p-3 dark:border-gray-800"><img src={product.imageUrl || product.images?.[0]?.url || '/placeholder-product.svg'} alt={product.name} className="h-10 w-10 rounded object-cover" /><div className="min-w-0"><p className="truncate text-sm font-medium">{product.name}</p><p className="text-xs text-gray-400">{product.soldCount} sold</p></div></div>)}</div></Card>
    </div>
  );
}

export function AdminUsers() {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const users = useQuery({
    queryKey: ['admin-users', page, q, role],
    queryFn: async () => { const params = new URLSearchParams({ page: String(page) }); if (q) params.set('q', q); if (role) params.set('role', role); const response = await api.get<User[]>('/admin/users?' + params); return { items: response.data, meta: response.meta as PaginationMeta }; },
    refetchInterval: 15000,
  });
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: unknown }) => api.patch(`/admin/users/${id}`, body),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-users'] }); toast('User updated'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const { user: currentUser } = useAuthStore();
  const superAdmin = currentUser?.role === 'SUPER_ADMIN';
  const generateCode = useMutation({
    mutationFn: (id: string) => api.post<{ devVerificationCode?: string }>(`/admin/users/${id}/verification-code`),
    onSuccess: (result) => toast(result.data.devVerificationCode ? `Verification code: ${result.data.devVerificationCode}` : 'Verification code sent'),
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  return (
    <div className="space-y-6">
      <SectionHeading title="Users" subtitle="Manage roles, status and email verification." action={<div className="flex w-full min-w-0 flex-wrap gap-2 sm:w-auto"><Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search email or name" className="w-full sm:w-56" /><Select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} className="w-full sm:w-auto"><option value="">All roles</option>{['CUSTOMER', 'SELLER', 'SUPER_ADMIN'].map((r) => <option key={r} value={r}>{titleCase(r)}</option>)}</Select></div>} />
      {users.isLoading ? <Card><Spinner /></Card> : !users.data?.items.length ? <EmptyState title="No users found" icon={<Users className="h-10 w-10" />} /> : <>
        <div className="space-y-3 md:hidden">
          {users.data.items.map((user) => <Card key={user.id} className="space-y-3 p-4">
            <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-gray-500">User</p><p className="mt-1 break-words font-semibold">{user.profile ? `${user.profile.firstName} ${user.profile.lastName}` : '—'}</p><p className="break-all text-xs text-gray-400">{user.email}</p></div>
            <div className="grid min-w-0 grid-cols-2 gap-3">
              <div className="min-w-0"><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Role</p>{user.role === 'ADMIN' ? <Select aria-label={`Replace legacy admin role for ${user.email}`} value="" onChange={(e) => update.mutate({ id: user.id, body: { role: e.target.value } })}><option value="" disabled>Legacy admin role</option><option value="CUSTOMER">Customer</option><option value="SELLER">Seller</option><option value="SUPER_ADMIN">Super Admin</option></Select> : <Select aria-label={`Role for ${user.email}`} value={user.role} onChange={(e) => update.mutate({ id: user.id, body: { role: e.target.value } })}><option value="CUSTOMER">Customer</option><option value="SELLER">Seller</option><option value="SUPER_ADMIN">Super Admin</option></Select>}</div>
              <div><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Status</p><Badge tone={user.status === 'ACTIVE' ? 'green' : 'yellow'}>{titleCase(user.status)}</Badge></div>
              <div><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Verified</p><span className="inline-flex items-center gap-1 text-sm">{user.emailVerified ? <><CheckCircle2 className="h-4 w-4 text-emerald-500" />Yes</> : 'No'}</span></div>
              <div><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Joined</p><p className="text-sm">{date(user.createdAt)}</p></div>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
              {superAdmin && !user.emailVerified && <Button size="sm" variant="outline" loading={generateCode.isPending} onClick={() => generateCode.mutate(user.id)}>Generate code</Button>}
              <Button size="sm" variant="ghost" onClick={() => update.mutate({ id: user.id, body: { status: user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' } })}>{user.status === 'ACTIVE' ? <><Ban className="h-4 w-4" />Suspend</> : <><CheckCircle2 className="h-4 w-4" />Activate</>}</Button>
            </div>
          </Card>)}
        </div>
        <Card className="hidden min-w-0 overflow-x-auto md:block"><table className="w-full text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/60"><tr><th className="p-4">User</th><th>Role</th><th>Status</th><th>Verified</th><th>Joined</th><th className="text-right">Actions</th></tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-800">{users.data.items.map((user) => <tr key={user.id}><td className="p-4"><p className="font-medium">{user.profile ? `${user.profile.firstName} ${user.profile.lastName}` : '—'}</p><p className="text-xs text-gray-400">{user.email}</p></td><td><Select value={user.role === 'ADMIN' ? '' : user.role} onChange={(e) => update.mutate({ id: user.id, body: { role: e.target.value.toUpperCase().replace(/[\s-]+/g, '_') } })} className="w-36"><option value="CUSTOMER">Customer</option><option value="SELLER">Seller</option>{user.role === 'ADMIN' && <option value="" disabled>Legacy admin role</option>}<option value="SUPER_ADMIN">Super Admin</option></Select></td><td><Badge tone={user.status === 'ACTIVE' ? 'green' : 'yellow'}>{titleCase(user.status)}</Badge></td><td>{user.emailVerified ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : '—'}</td><td>{date(user.createdAt)}</td><td className="text-right"><div className="flex justify-end gap-2">{superAdmin && !user.emailVerified && <Button size="sm" variant="outline" loading={generateCode.isPending} onClick={() => generateCode.mutate(user.id)}>Generate code</Button>}<Button size="sm" variant="ghost" onClick={() => update.mutate({ id: user.id, body: { status: user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' } })}>{user.status === 'ACTIVE' ? <><Ban className="h-4 w-4" />Suspend</> : <><CheckCircle2 className="h-4 w-4" />Activate</>}</Button></div></td></tr>)}</tbody></table></Card>
      </>}
      <PaginationControl meta={users.data?.meta} onPage={setPage} />
    </div>
  );
}

export function AdminSellers() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const sellers = useQuery({
    queryKey: ['admin-sellers', page, status],
    queryFn: async () => { const params = new URLSearchParams({ page: String(page) }); if (status) params.set('status', status); const response = await api.get<Seller[]>('/admin/sellers?' + params); return { items: response.data, meta: response.meta as PaginationMeta }; },
    refetchInterval: 15000,
  });
  const verify = useMutation({
    mutationFn: ({ id, approve, commissionRate }: { id: string; approve: boolean; commissionRate?: number }) => api.patch(`/admin/sellers/${id}/verify`, { approve, commissionRate }),
    onSuccess: (_data, variables) => { queryClient.invalidateQueries({ queryKey: ['admin-sellers'] }); toast(variables.approve ? 'Seller approved' : 'Seller rejected'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  return (
    <div className="space-y-6">
      <SectionHeading title="Sellers" subtitle="Approve applications and set commission rates." action={<Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{['PENDING', 'ACTIVE', 'REJECTED', 'SUSPENDED'].map((s) => <option key={s}>{s}</option>)}</Select>} />
      {sellers.isLoading ? <Card><Spinner /></Card> : !sellers.data?.items.length ? <EmptyState title="No sellers found" icon={<Store className="h-10 w-10" />} /> : <>
        <ResponsiveRecordCards records={sellers.data.items.map((seller) => ({ id: seller.id, title: seller.store?.name ?? seller.businessName, subtitle: seller.store?.slug ? `/${seller.store.slug}` : undefined, fields: [{ label: 'Owner', value: seller.user?.email ?? '—' }, { label: 'Status', value: <Badge tone={seller.status === 'ACTIVE' ? 'green' : seller.status === 'REJECTED' ? 'red' : 'yellow'}>{titleCase(seller.status)}</Badge> }, { label: 'Commission', value: `${seller.commissionRate}%` }], actions: <Button size="sm" variant="outline" loading={verify.isPending} onClick={() => verify.mutate({ id: seller.id, approve: seller.status !== 'ACTIVE', commissionRate: seller.commissionRate })}>{seller.status === 'ACTIVE' ? 'Suspend review' : 'Approve'}</Button> }))} />
        <Card className="hidden min-w-0 overflow-x-auto md:block"><table className="w-full text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/60"><tr><th className="p-4">Store</th><th>Owner</th><th>Status</th><th>Commission</th><th className="text-right">Actions</th></tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-800">{sellers.data.items.map((seller) => <tr key={seller.id}><td className="p-4"><p className="font-medium">{seller.store?.name ?? seller.businessName}</p><p className="text-xs text-gray-400">/{seller.store?.slug}</p></td><td>{seller.user?.email ?? '—'}</td><td><Badge tone={seller.status === 'ACTIVE' ? 'green' : seller.status === 'REJECTED' ? 'red' : 'yellow'}>{titleCase(seller.status)}</Badge></td><td>{seller.commissionRate}%</td><td className="text-right"><Button size="sm" variant="outline" loading={verify.isPending} onClick={() => verify.mutate({ id: seller.id, approve: seller.status !== 'ACTIVE', commissionRate: seller.commissionRate })}>{seller.status === 'ACTIVE' ? 'Suspend review' : 'Approve'}</Button></td></tr>)}</tbody></table></Card>
      </>}
      <PaginationControl meta={sellers.data?.meta} onPage={setPage} />
    </div>
  );
}

export function AdminProducts() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const products = useQuery({
    queryKey: ['admin-products', page, status],
    queryFn: async () => { const params = new URLSearchParams({ page: String(page) }); if (status) params.set('status', status); const response = await api.get<Product[]>('/admin/products?' + params); return { items: response.data, meta: response.meta as PaginationMeta }; },
  });
  const moderate = useMutation({
    mutationFn: ({ id, status: next }: { id: string; status: string }) => api.patch(`/admin/products/${id}/status`, { status: next }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-products'] }); toast('Product status updated'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  return (
    <div className="space-y-6">
      <SectionHeading title="Product moderation" subtitle="Approve or reject listings across the marketplace." action={<Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{['DRAFT', 'ACTIVE', 'INACTIVE', 'REJECTED'].map((s) => <option key={s}>{s}</option>)}</Select>} />
      {products.isLoading ? <Card><Spinner /></Card> : !products.data?.items.length ? <EmptyState title="No products found" icon={<Package className="h-10 w-10" />} /> : <>
        <ResponsiveRecordCards records={products.data.items.map((product) => ({ id: product.id, title: product.name, subtitle: product.sku, fields: [{ label: 'Seller', value: product.seller?.store?.name ?? '—' }, { label: 'Price', value: `$${Number(product.price).toFixed(2)}` }, { label: 'Status', value: <Badge tone={product.status === 'ACTIVE' ? 'green' : product.status === 'REJECTED' ? 'red' : 'gray'}>{titleCase(product.status)}</Badge> }], actions: <Select aria-label={`Status for ${product.name}`} value={product.status} onChange={(e) => moderate.mutate({ id: product.id, status: e.target.value })}><option>ACTIVE</option><option>INACTIVE</option><option>DRAFT</option><option>REJECTED</option></Select> }))} />
        <Card className="hidden min-w-0 overflow-x-auto md:block"><table className="w-full text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/60"><tr><th className="p-4">Product</th><th>Seller</th><th>Price</th><th>Status</th><th className="text-right">Actions</th></tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-800">{products.data.items.map((product) => <tr key={product.id}><td className="p-4"><div className="flex items-center gap-3"><img src={product.imageUrl || product.images?.[0]?.url || '/placeholder-product.svg'} alt={product.name} className="h-10 w-10 rounded object-cover" /><div><p className="font-medium">{product.name}</p><p className="text-xs text-gray-400">{product.sku}</p></div></div></td><td>{product.seller?.store?.name ?? '—'}</td><td>${Number(product.price).toFixed(2)}</td><td><Badge tone={product.status === 'ACTIVE' ? 'green' : product.status === 'REJECTED' ? 'red' : 'gray'}>{titleCase(product.status)}</Badge></td><td className="text-right"><Select value={product.status} onChange={(e) => moderate.mutate({ id: product.id, status: e.target.value })} className="w-32"><option>ACTIVE</option><option>INACTIVE</option><option>DRAFT</option><option>REJECTED</option></Select></td></tr>)}</tbody></table></Card>
      </>}
      <PaginationControl meta={products.data?.meta} onPage={setPage} />
    </div>
  );
}

export function AdminCategories() {
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const categories = useQuery({ queryKey: ['admin-categories'], queryFn: async () => (await api.get<Category[]>('/admin/categories')).data });
  const [form, setForm] = useState({ name: '', slug: '', description: '', imageUrl: '', icon: '' });
  const [editId, setEditId] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: () => editId ? api.patch(`/admin/categories/${editId}`, form) : api.post('/admin/categories', form),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-categories'] }); queryClient.invalidateQueries({ queryKey: ['categories'] }); setForm({ name: '', slug: '', description: '', imageUrl: '', icon: '' }); setEditId(null); toast('Category saved'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const remove = useMutation({ mutationFn: (id: string) => api.delete(`/admin/categories/${id}`), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-categories'] }); toast('Category deleted'); }, onError: (error) => toast(errorMessage(error), 'error') });
  return (
    <div className="space-y-6">
      <SectionHeading title="Categories" subtitle="Organise the marketplace catalogue." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6"><h2 className="font-semibold">{editId ? 'Edit category' : 'New category'}</h2><form onSubmit={(e: FormEvent) => { e.preventDefault(); save.mutate(); }} className="mt-4 space-y-4"><Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} /><Input label="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} pattern="[a-z0-9\-]+" required /><Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} /><Input label="Image URL" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} /><Input label="Icon" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} /><div className="flex gap-2"><Button type="submit" loading={save.isPending}>{editId ? 'Save changes' : 'Create category'}</Button>{editId && <Button type="button" variant="ghost" onClick={() => setEditId(null)}>Cancel</Button>}</div></form></Card>
        <Card className="p-6"><h2 className="font-semibold">All categories</h2><div className="mt-4 space-y-2">{categories.data?.map((category) => <div key={category.id} className="flex items-center justify-between rounded-lg border border-gray-100 p-3 dark:border-gray-800"><div><p className="font-medium">{category.name}</p><p className="text-xs text-gray-400">/{category.slug}</p></div><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => { setEditId(category.id); setForm({ name: category.name, slug: category.slug, description: '', imageUrl: category.imageUrl ?? '', icon: category.icon ?? '' }); }}>Edit</Button><Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove.mutate(category.id)}><Trash2 className="h-4 w-4" /></Button></div></div>)}</div></Card>
      </div>
    </div>
  );
}

export function AdminBrands() {
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const brands = useQuery({ queryKey: ['admin-brands'], queryFn: async () => (await api.get<any[]>('/admin/brands')).data });
  const [form, setForm] = useState({ name: '', slug: '', logoUrl: '' });
  const create = useMutation({
    mutationFn: () => api.post('/admin/brands', form),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-brands'] }); setForm({ name: '', slug: '', logoUrl: '' }); toast('Brand created'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  return (
    <div className="space-y-6"><SectionHeading title="Brands" subtitle="Maintain trusted product brands." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6"><form onSubmit={(e: FormEvent) => { e.preventDefault(); create.mutate(); }} className="space-y-4"><Input label="Brand name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} /><Input label="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} pattern="[a-z0-9\-]+" required /><Input label="Logo URL" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} /><Button type="submit" loading={create.isPending}><Plus className="h-4 w-4" />Add brand</Button></form></Card>
        <Card className="p-6"><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{brands.data?.map((brand) => <div key={brand.id} className="rounded-lg border border-gray-100 p-3 text-center text-sm dark:border-gray-800"><p className="font-semibold">{brand.name}</p><p className="text-xs text-gray-400">/{brand.slug}</p></div>)}</div></Card>
      </div>
    </div>
  );
}

export function AdminCoupons() {
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const coupons = useQuery({ queryKey: ['admin-coupons'], queryFn: async () => (await api.get<any[]>('/admin/coupons')).data });
  const [form, setForm] = useState({ code: '', type: 'PERCENT', value: '10', minOrder: '0', usageLimit: '', endsAt: '' });
  const create = useMutation({
    mutationFn: () => api.post('/admin/coupons', { ...form, value: Number(form.value), minOrder: Number(form.minOrder), usageLimit: form.usageLimit ? Number(form.usageLimit) : null, endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-coupons'] }); setForm({ ...form, code: '' }); toast('Coupon created'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const remove = useMutation({ mutationFn: (id: string) => api.delete(`/admin/coupons/${id}`), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-coupons'] }); toast('Coupon deleted'); } });
  const toggle = useMutation({ mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => api.patch(`/admin/coupons/${id}`, { isActive }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-coupons'] }) });
  return (
    <div className="space-y-6"><SectionHeading title="Coupons" subtitle="Create discounts and track redemptions." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6"><form onSubmit={(e: FormEvent) => { e.preventDefault(); create.mutate(); }} className="space-y-4"><Input label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required minLength={3} /><Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="PERCENT">Percent</option><option value="FIXED">Fixed amount</option></Select><Input label="Value" type="number" min="0.01" step="0.01" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} required /><Input label="Minimum order" type="number" min="0" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value })} /><Input label="Usage limit" type="number" min="1" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} /><Input label="Expires at" type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} /><Button type="submit" loading={create.isPending}><Plus className="h-4 w-4" />Create coupon</Button></form></Card>
        <Card className="p-6"><h2 className="font-semibold">All coupons</h2><div className="mt-4 space-y-2">{coupons.data?.length ? coupons.data.map((coupon) => <div key={coupon.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 p-3 dark:border-gray-800"><div><p className="font-mono font-semibold">{coupon.code}</p><p className="text-xs text-gray-400">{coupon.type === 'PERCENT' ? `${coupon.value}%` : `$${coupon.value}`} · {coupon.usedCount}/{coupon.usageLimit ?? '∞'} used</p></div><div className="flex items-center gap-1"><Badge tone={coupon.isActive ? 'green' : 'gray'}>{coupon.isActive ? 'Active' : 'Inactive'}</Badge><Button size="sm" variant="ghost" onClick={() => toggle.mutate({ id: coupon.id, isActive: !coupon.isActive })}>{coupon.isActive ? 'Disable' : 'Enable'}</Button><Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove.mutate(coupon.id)}><Trash2 className="h-4 w-4" /></Button></div></div>) : <p className="text-sm text-gray-500">No coupons yet.</p>}</div></Card>
      </div>
    </div>
  );
}

export function AdminPromotions() {
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const promotions = useQuery({ queryKey: ['admin-promotions'], queryFn: async () => (await api.get<any[]>('/admin/promotions')).data });
  const [form, setForm] = useState({ name: '', description: '', startsAt: new Date().toISOString().slice(0, 16), endsAt: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 16) });
  const create = useMutation({
    mutationFn: () => api.post('/admin/promotions', { ...form, startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString() }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-promotions'] }); setForm({ ...form, name: '', description: '' }); toast('Promotion created'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const remove = useMutation({ mutationFn: (id: string) => api.delete(`/admin/promotions/${id}`), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-promotions'] }) });
  return (
    <div className="space-y-6"><SectionHeading title="Site promotions" subtitle="Campaigns visible across the marketplace." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6"><form onSubmit={(e: FormEvent) => { e.preventDefault(); create.mutate(); }} className="space-y-4"><Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} /><Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} /><Input label="Starts" type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} required /><Input label="Ends" type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} required /><Button type="submit" loading={create.isPending}>Create campaign</Button></form></Card>
        <Card className="p-6">{promotions.data?.length ? promotions.data.map((promo) => <div key={promo.id} className="flex items-start justify-between rounded-lg border border-gray-100 p-3 dark:border-gray-800"><div><p className="font-semibold">{promo.name}</p><p className="text-xs text-gray-400">{date(promo.startsAt)} → {date(promo.endsAt)}</p></div><Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove.mutate(promo.id)}><Trash2 className="h-4 w-4" /></Button></div>) : <p className="text-sm text-gray-500">No campaigns yet.</p>}</Card>
      </div>
    </div>
  );
}

export function AdminRefunds() {
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const refunds = useQuery({ queryKey: ['admin-refunds'], queryFn: async () => (await api.get<any[]>('/orders/admin/refunds')).data });
  const process = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) => api.post(`/orders/admin/refunds/${id}/process`, { action }),
    onSuccess: (_data, vars) => { queryClient.invalidateQueries({ queryKey: ['admin-refunds'] }); toast(`Refund ${vars.action.toLowerCase()}`); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const { formatMoney } = useMoney();
  return (
    <div className="space-y-6"><SectionHeading title="Refund queue" subtitle="Approve, process or reject customer refund requests." />
      {refunds.data?.length ? <>
        <ResponsiveRecordCards records={refunds.data.map((refund) => ({ id: refund.id, title: `Refund ${refund.id.slice(0, 12)}`, subtitle: dateTime(refund.createdAt), fields: [{ label: 'Reason', value: refund.reason }, { label: 'Amount', value: formatMoney(refund.amount) }, { label: 'Status', value: <Badge tone={refund.status === 'PROCESSED' ? 'green' : refund.status === 'REJECTED' ? 'red' : 'yellow'}>{titleCase(refund.status)}</Badge> }], actions: <><Button size="sm" variant="outline" loading={process.isPending} onClick={() => process.mutate({ id: refund.id, action: 'PROCESSED' })}>Process</Button><Button size="sm" variant="ghost" className="text-red-600" onClick={() => process.mutate({ id: refund.id, action: 'REJECTED' })}>Reject</Button></> }))} />
        <Card className="hidden min-w-0 overflow-x-auto md:block"><table className="w-full text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/60"><tr><th className="p-4">Refund</th><th>Reason</th><th>Amount</th><th>Status</th><th className="text-right">Actions</th></tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-800">{refunds.data.map((refund) => <tr key={refund.id}><td className="p-4"><p className="font-medium">{refund.id.slice(0, 12)}</p><p className="text-xs text-gray-400">{dateTime(refund.createdAt)}</p></td><td className="max-w-xs truncate">{refund.reason}</td><td className="font-semibold">{formatMoney(refund.amount)}</td><td><Badge tone={refund.status === 'PROCESSED' ? 'green' : refund.status === 'REJECTED' ? 'red' : 'yellow'}>{titleCase(refund.status)}</Badge></td><td className="text-right"><div className="flex justify-end gap-1"><Button size="sm" variant="outline" loading={process.isPending} onClick={() => process.mutate({ id: refund.id, action: 'PROCESSED' })}>Process</Button><Button size="sm" variant="ghost" className="text-red-600" onClick={() => process.mutate({ id: refund.id, action: 'REJECTED' })}>Reject</Button></div></td></tr>)}</tbody></table></Card>
      </> : <EmptyState title="No refund requests" icon={<RotateCcw className="h-10 w-10" />} />}
    </div>
  );
}

export function AdminReports() {
  const { formatMoney } = useMoney();
  const reports = useQuery({ queryKey: ['admin-reports'], queryFn: async () => (await api.get<any>('/admin/reports')).data });
  if (reports.isLoading) return <Spinner />;
  if (reports.isError) return <ErrorState message={errorMessage(reports.error)} />;
  const data = reports.data;
  return (
    <div className="space-y-6"><SectionHeading title="Reports" subtitle="Marketplace performance at a glance." />
      <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4"><StatCard label="Total revenue" value={formatMoney(data.summary.revenue)} icon={<Wallet className="h-5 w-5" />} /><StatCard label="Orders" value={data.summary.orders} icon={<ClipboardList className="h-5 w-5" />} tone="blue" /><StatCard label="Average order" value={formatMoney(data.summary.averageOrderValue)} icon={<BadgeDollarSign className="h-5 w-5" />} tone="green" /></div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6"><h2 className="font-semibold">Revenue by country</h2><div className="mt-4 space-y-3">{data.byCountry.map((row: any) => <div key={row.country} className="flex items-center justify-between text-sm"><span>{row.country}</span><span className="font-semibold">{formatMoney(row.revenue)} · {row.orders} orders</span></div>)}{!data.byCountry.length && <p className="text-sm text-gray-500">No data yet.</p>}</div></Card>
        <Card className="p-6"><h2 className="font-semibold">Top sellers</h2><div className="mt-4 space-y-3">{data.topSellers.slice(0, 8).map((seller: any) => <div key={seller.id} className="flex items-center justify-between text-sm"><span>{seller.name ?? 'Unnamed store'}</span><span className="font-semibold">{formatMoney(seller.revenue)} · {seller.orders} orders</span></div>)}</div></Card>
      </div>
      <Card className="p-6"><h2 className="font-semibold">Inventory health</h2><div className="mt-4 flex flex-wrap gap-8"><div><p className="text-sm text-gray-500">Inventory value</p><p className="text-2xl font-bold">{formatMoney(data.inventoryValue)}</p></div><div><p className="text-sm text-gray-500">Low-stock products</p><p className="text-2xl font-bold">{data.lowStock}</p></div></div></Card>
    </div>
  );
}

export function AdminLogs() {
  const [page, setPage] = useState(1);
  const logs = useQuery({
    queryKey: ['admin-logs', page],
    queryFn: async () => { const response = await api.get<any[]>('/admin/logs?page=' + page); return { items: response.data, meta: response.meta as PaginationMeta }; },
  });
  return (
    <div className="space-y-6"><SectionHeading title="Audit logs" subtitle="Immutable record of administrative actions." />
      {logs.isLoading ? <Card><Spinner /></Card> : <>
        <ResponsiveRecordCards records={(logs.data?.items ?? []).map((log) => ({ id: log.id, title: <Badge tone="blue">{log.action}</Badge>, fields: [{ label: 'Entity', value: `${log.entity} ${log.entityId?.slice(0, 8) ?? ''}` }, { label: 'Admin', value: log.admin?.email ?? log.adminId?.slice(0, 8) ?? 'System' }, { label: 'IP', value: log.ipAddress ?? '—' }, { label: 'When', value: dateTime(log.createdAt) }] }))} />
        <Card className="hidden min-w-0 overflow-x-auto md:block"><table className="w-full text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/60"><tr><th className="p-4">Action</th><th>Entity</th><th>Admin</th><th>IP</th><th>When</th></tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-800">{logs.data?.items.map((log) => <tr key={log.id}><td className="p-4"><Badge tone="blue">{log.action}</Badge></td><td>{log.entity} {log.entityId?.slice(0, 8)}</td><td>{log.admin?.email ?? log.adminId?.slice(0, 8) ?? 'System'}</td><td className="font-mono text-xs">{log.ipAddress ?? '—'}</td><td>{dateTime(log.createdAt)}</td></tr>)}</tbody></table></Card>
      </>}
      <PaginationControl meta={logs.data?.meta} onPage={setPage} />
    </div>
  );
}

export function AdminSettings() {
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: ['admin-settings'], queryFn: async () => (await api.get<Record<string, unknown>>('/admin/settings')).data });
  const [form, setForm] = useState<Record<string, string>>({});
  useEffect(() => {
    if (settings.data) setForm(Object.fromEntries(Object.entries(settings.data).map(([key, value]) => [key, String(value ?? '')])));
  }, [settings.data]);
  const save = useMutation({
    mutationFn: () => api.patch('/admin/settings', Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value]))),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-settings'] }); toast('Settings saved'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const keys = Array.from(new Set(['platformCommissionRate', 'taxRate', 'shippingBaseFee', 'supportEmail', ...Object.keys(form)]));
  return (
    <div className="space-y-6"><SectionHeading title="Marketplace settings" subtitle="Values here are used by checkout, sellers and support." />
      <Card className="p-6"><form onSubmit={(e: FormEvent) => { e.preventDefault(); save.mutate(); }} className="grid gap-4 sm:grid-cols-2">{keys.map((key) => <Input key={key} label={key.replace(/([A-Z])/g, ' $1')} value={form[key] ?? ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />)}<div className="sm:col-span-2"><Button type="submit" loading={save.isPending}><ShieldCheck className="h-4 w-4" />Save settings</Button></div></form></Card>
    </div>
  );
}
